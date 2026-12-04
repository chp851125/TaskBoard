import type {
  BoardDetailDto,
  BoardRequest,
  BoardSummaryDto,
  CreateBoardRequest,
  MemberCandidateDto,
} from '../types';
import { apiRequest } from './client';

export const boardsApi = {
  getMine: () => apiRequest<BoardSummaryDto[]>('/boards'),
  get: (boardId: number) => apiRequest<BoardDetailDto>(`/boards/${boardId}`),
  /** 建立新看板時可邀請的使用者。 */
  getNewBoardCandidates: () => apiRequest<MemberCandidateDto[]>('/boards/member-candidates'),
  create: (request: CreateBoardRequest) =>
    apiRequest<BoardDetailDto>('/boards', { method: 'POST', body: request }),
  update: (boardId: number, request: BoardRequest) =>
    apiRequest<BoardDetailDto>(`/boards/${boardId}`, { method: 'PUT', body: request }),
  remove: (boardId: number) => apiRequest<void>(`/boards/${boardId}`, { method: 'DELETE' }),
};
