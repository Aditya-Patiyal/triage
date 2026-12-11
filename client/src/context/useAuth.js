import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

/** Access { user, status, login, register, logout } from any component. */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
