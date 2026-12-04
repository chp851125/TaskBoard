import type {
  AddMemberRequest,
  BoardMemberDto,
  MemberCandidateDto,
  UpdateMemberRoleRequest,
} from '../types';
import { apiRequest } from './client';

const base = (boardId: number) => `/boards/${boardId}/members`;

export const membersApi = {
  getCandidates: (boardId: number) =>
    apiRequest<MemberCandidateDto[]>(`${base(boardId)}/candidates`),
  add: (boardId: number, request: AddMemberRequest) =>
    apiRequest<BoardMemberDto>(base(boardId), { method: 'POST', body: request }),
  changeRole: (boardId: number, userId: number, request: UpdateMemberRoleRequest) =>
    apiRequest<BoardMemberDto>(`${base(boardId)}/${userId}`, { method: 'PUT', body: request }),
  remove: (boardId: number, userId: number) =>
    apiRequest<void>(`${base(boardId)}/${userId}`, { method: 'DELETE' }),
};
