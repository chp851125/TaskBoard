import type { CardDto, CardFilter, CreateCardRequest, MoveCardRequest, UpdateCardRequest } from '../types';
import { apiRequest } from './client';

const base = (boardId: number) => `/boards/${boardId}/cards`;

export const cardsApi = {
  /** 未封存卡片；filter 的條件以 AND 組合。 */
  getAll: (boardId: number, filter?: CardFilter) =>
    apiRequest<CardDto[]>(base(boardId), { query: { ...filter } }),
  getArchived: (boardId: number) => apiRequest<CardDto[]>(`${base(boardId)}/archived`),
  get: (boardId: number, cardId: number) => apiRequest<CardDto>(`${base(boardId)}/${cardId}`),
  create: (boardId: number, request: CreateCardRequest) =>
    apiRequest<CardDto>(base(boardId), { method: 'POST', body: request }),
  /** 版本不符時丟 409，ApiError.latest 為最新的 CardDto（B10）。 */
  update: (boardId: number, cardId: number, request: UpdateCardRequest) =>
    apiRequest<CardDto>(`${base(boardId)}/${cardId}`, { method: 'PUT', body: request }),
  /** 跨欄或同欄改順序；targetIndex 是目標欄未封存卡片中的位置（B5、B10）。 */
  move: (boardId: number, cardId: number, request: MoveCardRequest) =>
    apiRequest<CardDto>(`${base(boardId)}/${cardId}/move`, { method: 'PUT', body: request }),
  archive: (boardId: number, cardId: number) =>
    apiRequest<CardDto>(`${base(boardId)}/${cardId}/archive`, { method: 'POST' }),
  restore: (boardId: number, cardId: number) =>
    apiRequest<CardDto>(`${base(boardId)}/${cardId}/restore`, { method: 'POST' }),
};
