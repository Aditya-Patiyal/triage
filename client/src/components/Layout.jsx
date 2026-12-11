import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { Avatar } from './Avatar.jsx';

export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="var(--accent)" />
        <path
          d="M5 17h6l3-7 4 13 3-6h6"
          fill="none"
          stroke="#fff"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Triage
    </span>
  );
}

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand" aria-label="Triage home">
            <Logo />
          </Link>
          <nav className="nav" aria-label="Main">
            <NavLink to="/" end>
              Dashboard
            </NavLink>
            <NavLink to="/incidents">Incidents</NavLink>
          </nav>
          <div className="topbar-right">
            <Link to="/incidents/new" className="btn btn-primary btn-sm">
              + Report incident
            </Link>
            <span className="user-chip" title={user.email}>
              <Avatar name={user.name} size={26} />
              <span className="user-name">{user.name}</span>
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </div>
  );
}
