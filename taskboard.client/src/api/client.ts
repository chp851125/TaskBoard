import type { ProblemDetails } from '../types';
import { ApiError } from './ApiError';
import { clearToken, getToken } from './tokenStorage';

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  /** null、undefined、空字串的參數不送出。 */
  query?: Record<string, QueryValue>;
  /** 不帶 token，401 也不觸發登出（登入、Dev 端點）。 */
  anonymous?: boolean;
  signal?: AbortSignal;
}

let unauthorizedHandler: (() => void) | null = null;

/** 由 AuthProvider 註冊：token 失效時清除登入狀態，路由保護會導回登入頁。 */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined && value !== '') params.set(key, String(value));
  }
  const search = params.toString();
  return `/api${path}${search ? `?${search}` : ''}`;
}

async function readProblem(response: Response): Promise<ProblemDetails> {
  try {
    const data: unknown = await response.json();
    return typeof data === 'object' && data !== null ? (data as ProblemDetails) : {};
  } catch {
    return {}; // 非 JSON（例如後端未啟動時 proxy 回的空白 500）。
  }
}

/** path 不含 /api 前綴，例如 '/auth/me'。 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, anonymous = false, signal } = options;
  const token = anonymous ? null : getToken();

  const headers = new Headers({ Accept: 'application/json' });
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (body !== undefined) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0);
  }

  if (!response.ok) {
    // 只處理「目前這張 token」的 401：切換使用者後才回來的舊請求不能把新的登入踢掉。
    if (response.status === 401 && !anonymous && token === getToken()) {
      clearToken();
      unauthorizedHandler?.();
    }
    throw new ApiError(response.status, await readProblem(response));
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
