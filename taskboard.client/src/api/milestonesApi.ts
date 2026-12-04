import type { MilestoneDto, MilestoneRequest } from '../types';
import { apiRequest } from './client';

const base = (boardId: number) => `/boards/${boardId}/milestones`;

export const milestonesApi = {
  create: (boardId: number, request: MilestoneRequest) =>
    apiRequest<MilestoneDto>(base(boardId), { method: 'POST', body: request }),
  update: (boardId: number, milestoneId: number, request: MilestoneRequest) =>
    apiRequest<MilestoneDto>(`${base(boardId)}/${milestoneId}`, { method: 'PUT', body: request }),
  remove: (boardId: number, milestoneId: number) =>
    apiRequest<void>(`${base(boardId)}/${milestoneId}`, { method: 'DELETE' }),
};
