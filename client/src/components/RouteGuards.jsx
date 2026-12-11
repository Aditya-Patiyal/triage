import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { Spinner } from './Feedback.jsx';

/** Only signed-in users. Others go to /login and come back here afterwards. */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Spinner label="Restoring your session…" />;
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

/** Login/register pages: signed-in users are sent to the dashboard. */
export function GuestOnly() {
  const { status } = useAuth();
  if (status === 'loading') return <Spinner label="Restoring your session…" />;
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return <Outlet />;
}
