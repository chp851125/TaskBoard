import type { CommentDto, CreateCommentRequest } from '../types';
import { apiRequest } from './client';

const base = (boardId: number, cardId: number) => `/boards/${boardId}/cards/${cardId}/comments`;

export const commentsApi = {
  /** 舊到新。 */
  getAll: (boardId: number, cardId: number) => apiRequest<CommentDto[]>(base(boardId, cardId)),
  create: (boardId: number, cardId: number, request: CreateCommentRequest) =>
    apiRequest<CommentDto>(base(boardId, cardId), { method: 'POST', body: request }),
  remove: (boardId: number, cardId: number, commentId: number) =>
    apiRequest<void>(`${base(boardId, cardId)}/${commentId}`, { method: 'DELETE' }),
};
