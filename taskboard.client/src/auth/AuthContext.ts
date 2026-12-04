import { createContext } from 'react';
import type { LoginResponse, UserDto } from '../types';

export type AuthState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; user: UserDto }
  /** 有 token 但暫時無法向伺服器確認（例如後端未啟動）。 */
  | { status: 'error'; message: string };

export interface AuthContextValue {
  state: AuthState;
  /** 目前使用者；未登入為 null。 */
  user: UserDto | null;
  login: (username: string, password: string) => Promise<void>;
  /** 直接以取得的 token 登入（Dev 快速切換使用者）。 */
  signIn: (response: LoginResponse) => void;
  logout: () => void;
  retry: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
