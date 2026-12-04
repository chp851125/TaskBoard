import type { DelayReportDto } from '../types';
import { apiRequest } from './client';

export const delaysApi = {
  /** boardId 省略代表所有可見看板。 */
  get: (boardId?: number) => apiRequest<DelayReportDto>('/delays', { query: { boardId } }),
};
