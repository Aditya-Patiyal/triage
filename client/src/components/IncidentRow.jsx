import { Link } from 'react-router-dom';
import { formatDuration, minutesBetween, timeAgo } from '../utils/format.js';
import { Person } from './Avatar.jsx';
import { SeverityBadge, StatusBadge } from './Badges.jsx';

/** One incident in a list: the whole row links to the detail page. */
export function IncidentRow({ incident }) {
  const resolved = incident.status === 'resolved';
  const duration = minutesBetween(incident.createdAt, resolved ? incident.resolvedAt : undefined);

  return (
    <li>
      <Link
        to={`/incidents/${incident.id}`}
        className={`incident-row sev-edge-${incident.severity.toLowerCase()}`}
      >
        <div className="incident-row-main">
          <div className="incident-row-badges">
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
            <span className="service-tag">{incident.service}</span>
          </div>
          <p className="incident-row-title">{incident.title}</p>
        </div>
        <div className="incident-row-meta">
          <Person user={incident.assignee} />
          <span className="muted" title={resolved ? 'Time to resolve' : 'Open for'}>
            {resolved
              ? `Resolved in ${formatDuration(duration)}`
              : `Open for ${formatDuration(duration)}`}
          </span>
          <span className="muted">{timeAgo(incident.createdAt)}</span>
        </div>
      </Link>
    </li>
  );
}
