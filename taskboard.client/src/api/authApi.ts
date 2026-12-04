import type { LoginRequest, LoginResponse, UserDto } from '../types';
import { apiRequest } from './client';

export const authApi = {
  login: (request: LoginRequest) =>
    apiRequest<LoginResponse>('/auth/login', { method: 'POST', body: request, anonymous: true }),
  getMe: () => apiRequest<UserDto>('/auth/me'),
};
