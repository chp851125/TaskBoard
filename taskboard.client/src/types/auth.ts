import type { GlobalRole } from './enums';

export interface UserDto {
  id: number;
  username: string;
  displayName: string;
  role: GlobalRole;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  /** ISO 8601（UTC）。 */
  expiresAt: string;
  user: UserDto;
}
