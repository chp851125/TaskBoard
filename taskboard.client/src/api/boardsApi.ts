import type { BoardDetailDto, BoardRequest, BoardSummaryDto } from '../types';
import { apiRequest } from './client';

export const boardsApi = {
  getMine: () => apiRequest<BoardSummaryDto[]>('/boards'),
  get: (boardId: number) => apiRequest<BoardDetailDto>(`/boards/${boardId}`),
  create: (request: BoardRequest) =>
    apiRequest<BoardDetailDto>('/boards', { method: 'POST', body: request }),
  update: (boardId: number, request: BoardRequest) =>
    apiRequest<BoardDetailDto>(`/boards/${boardId}`, { method: 'PUT', body: request }),
  remove: (boardId: number) => apiRequest<void>(`/boards/${boardId}`, { method: 'DELETE' }),
};
