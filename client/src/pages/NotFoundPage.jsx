import { Link } from 'react-router-dom';

export function NotFoundPage({ message = "We couldn't find that page." }) {
  return (
    <div className="state not-found">
      <p className="not-found-code">404</p>
      <p className="state-title">{message}</p>
      <Link to="/" className="btn btn-secondary">
        Back to dashboard
      </Link>
    </div>
  );
}
