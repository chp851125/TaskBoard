import type { LoginResponse, SeedVerifyReport, UserDto } from '../types';
import { apiRequest } from './client';

/** 僅後端 Development 環境存在的端點。 */
export const devApi = {
  getUsers: () => apiRequest<UserDto[]>('/dev/users', { anonymous: true }),
  switchUser: (userId: number) =>
    apiRequest<LoginResponse>(`/dev/switch-user/${userId}`, { method: 'POST', anonymous: true }),
  reset: () => apiRequest<SeedVerifyReport>('/dev/reset', { method: 'POST', anonymous: true }),
};
