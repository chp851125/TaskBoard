import type { ActivityLogDto, PagedResult } from '../types';
import { apiRequest } from './client';

export const activitiesApi = {
  /** 看板活動紀錄，新到舊分頁；page 從 1 起算。 */
  getByBoard: (boardId: number, page: number) =>
    apiRequest<PagedResult<ActivityLogDto>>(`/boards/${boardId}/activities`, { query: { page } }),
  /** 單張卡片的全部活動紀錄，新到舊。 */
  getByCard: (boardId: number, cardId: number) =>
    apiRequest<ActivityLogDto[]>(`/boards/${boardId}/cards/${cardId}/activities`),
};
