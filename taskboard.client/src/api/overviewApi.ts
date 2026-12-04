import type { DashboardDto, OverviewCardDto } from '../types';
import { apiRequest } from './client';

export const overviewApi = {
  getDashboard: () => apiRequest<DashboardDto>('/dashboard'),
  /** 到期日在 from ~ to（yyyy-MM-dd，含兩端）的卡片。 */
  getCalendar: (from: string, to: string) =>
    apiRequest<OverviewCardDto[]>('/calendar', { query: { from, to } }),
};
