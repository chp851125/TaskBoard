import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getErrorMessage } from '../api/ApiError';
import { authApi } from '../api/authApi';
import { setUnauthorizedHandler } from '../api/client';
import { clearToken, getToken, setToken } from '../api/tokenStorage';
import type { LoginResponse } from '../types';
import { AuthContext, type AuthContextValue, type AuthState } from './AuthContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() =>
    getToken() ? { status: 'loading' } : { status: 'anonymous' },
  );

  useEffect(() => {
    setUnauthorizedHandler(() => setState({ status: 'anonymous' }));
    return () => setUnauthorizedHandler(null);
  }, []);

  // 重新整理頁面後，用保存的 token 取回目前使用者。
  useEffect(() => {
    if (state.status !== 'loading') return;
    let cancelled = false;
    const token = getToken();
    // 等待期間若已改用別的 token（切換使用者、登出），丟棄這次結果。
    const isStale = () => cancelled || token !== getToken();
    authApi.getMe().then(
      (user) => {
        if (!isStale()) setState({ status: 'authenticated', user });
      },
      (error: unknown) => {
        // 401 已由 unauthorizedHandler 處理（token 已清除，isStale 為 true）。
        if (!isStale()) setState({ status: 'error', message: getErrorMessage(error) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [state.status]);

  const signIn = useCallback((response: LoginResponse) => {
    setToken(response.token);
    setState({ status: 'authenticated', user: response.user });
  }, []);

  const login = useCallback(
    async (username: string, password: string) => {
      signIn(await authApi.login({ username, password }));
    },
    [signIn],
  );

  const logout = useCallback(() => {
    clearToken();
    setState({ status: 'anonymous' });
  }, []);

  const retry = useCallback(() => setState({ status: 'loading' }), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      state,
      user: state.status === 'authenticated' ? state.user : null,
      login,
      signIn,
      logout,
      retry,
    }),
    [state, login, signIn, logout, retry],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
