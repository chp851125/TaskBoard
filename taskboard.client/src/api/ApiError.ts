import type { ProblemDetails } from '../types';

/** 所有 API 失敗都丟這個。status 為 0 代表連不到伺服器。message 為可直接顯示的繁體中文訊息。 */
export class ApiError extends Error {
  readonly status: number;
  readonly title: string;
  /** 模型驗證的欄位錯誤。 */
  readonly fieldErrors: Record<string, string[]>;
  /** 409 版本衝突時的最新資料。 */
  readonly latest: unknown;

  constructor(status: number, problem: ProblemDetails = {}) {
    const fieldErrors = problem.errors ?? {};
    const message =
      problem.detail ||
      Object.values(fieldErrors).flat().join(' ') ||
      problem.title ||
      (status === 0 ? '無法連線到伺服器。' : `請求失敗（HTTP ${status}）。`);
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.title = problem.title ?? '';
    this.fieldErrors = fieldErrors;
    this.latest = problem.latest;
  }
}

export function getErrorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : '發生未預期的錯誤。';
}
