import { useCallback, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/auth.js';
import { TOKEN_KEY, UNAUTHORIZED_EVENT } from '../api/client.js';
import { AuthContext } from './useAuth.js';

/**
 * Holds the signed-in user.
 * status: 'loading' (checking a saved token) | 'authenticated' | 'anonymous'
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() =>
    localStorage.getItem(TOKEN_KEY) ? 'loading' : 'anonymous',
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setStatus('anonymous');
  }, []);

  const startSession = useCallback(({ user: u, token }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(u);
    setStatus('authenticated');
    return u;
  }, []);

  // On page load, turn a saved token back into a user (or discard it if it's no longer valid).
  useEffect(() => {
    if (status !== 'loading') return;
    let cancelled = false;
    authApi
      .fetchMe()
      .then(({ user: u }) => {
        if (cancelled) return;
        setUser(u);
        setStatus('authenticated');
      })
      .catch(() => {
        if (!cancelled) logout();
      });
    return () => {
      cancelled = true;
    };
  }, [status, logout]);

  // Any API call that comes back 401 logs the user out (see api/client.js).
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout);
  }, [logout]);

  const value = useMemo(
    () => ({
      user,
      status,
      login: (credentials) => authApi.login(credentials).then(startSession),
      register: (details) => authApi.register(details).then(startSession),
      logout,
    }),
    [user, status, startSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
