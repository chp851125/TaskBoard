import type { LabelDto, LabelRequest } from '../types';
import { apiRequest } from './client';

const base = (boardId: number) => `/boards/${boardId}/labels`;

export const labelsApi = {
  create: (boardId: number, request: LabelRequest) =>
    apiRequest<LabelDto>(base(boardId), { method: 'POST', body: request }),
  update: (boardId: number, labelId: number, request: LabelRequest) =>
    apiRequest<LabelDto>(`${base(boardId)}/${labelId}`, { method: 'PUT', body: request }),
  remove: (boardId: number, labelId: number) =>
    apiRequest<void>(`${base(boardId)}/${labelId}`, { method: 'DELETE' }),
};
