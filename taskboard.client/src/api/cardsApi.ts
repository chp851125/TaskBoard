import type { CardDto } from '../types';
import { apiRequest } from './client';

export const cardsApi = {
  /** 未封存卡片。 */
  getAll: (boardId: number) => apiRequest<CardDto[]>(`/boards/${boardId}/cards`),
};
