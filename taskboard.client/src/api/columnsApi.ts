import type {
  ColumnDto,
  ColumnNameRequest,
  MoveColumnRequest,
  SetWipLimitRequest,
} from '../types';
import { apiRequest } from './client';

const base = (boardId: number) => `/boards/${boardId}/columns`;

export const columnsApi = {
  create: (boardId: number, request: ColumnNameRequest) =>
    apiRequest<ColumnDto>(base(boardId), { method: 'POST', body: request }),
  rename: (boardId: number, columnId: number, request: ColumnNameRequest) =>
    apiRequest<ColumnDto>(`${base(boardId)}/${columnId}`, { method: 'PUT', body: request }),
  move: (boardId: number, columnId: number, request: MoveColumnRequest) =>
    apiRequest<ColumnDto[]>(`${base(boardId)}/${columnId}/order`, { method: 'PUT', body: request }),
  setWipLimit: (boardId: number, columnId: number, request: SetWipLimitRequest) =>
    apiRequest<ColumnDto>(`${base(boardId)}/${columnId}/wip-limit`, {
      method: 'PUT',
      body: request,
    }),
  remove: (boardId: number, columnId: number) =>
    apiRequest<void>(`${base(boardId)}/${columnId}`, { method: 'DELETE' }),
};
