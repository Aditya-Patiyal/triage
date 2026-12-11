import { Link } from 'react-router-dom';
import { getStats, listIncidents } from '../api/incidents.js';
import { useAuth } from '../context/useAuth.js';
import { useAsync } from '../hooks/useAsync.js';
import { EmptyState, ErrorState, Spinner } from '../components/Feedback.jsx';
import { IncidentRow } from '../components/IncidentRow.jsx';
import { SEVERITIES, SEVERITY_LABELS, STATUSES, STATUS_LABELS } from '../utils/constants.js';
import { formatDuration } from '../utils/format.js';

function StatCard({ label, value, hint, tone, to }) {
  const content = (
    <>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {hint && <span className="stat-hint">{hint}</span>}
    </>
  );
  return to ? (
    <Link to={to} className={`stat-card ${tone ?? ''}`}>
      {content}
    </Link>
  ) : (
    <div className={`stat-card ${tone ?? ''}`}>{content}</div>
  );
}

function BarList({ title, rows, max }) {
  return (
    <section className="card">
      <h2 className="card-title">{title}</h2>
      <ul className="bar-list">
        {rows.map((row) => (
          <li key={row.key}>
            <Link to={row.to} className="bar-row">
              <span className="bar-label">{row.label}</span>
              <span className="bar-track">
                <span
                  className={`bar-fill ${row.className}`}
                  style={{ width: max ? `${(row.value / max) * 100}%` : 0 }}
                />
              </span>
              <span className="bar-value">{row.value}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useAsync(
    () =>
      Promise.all([
        getStats(),
        listIncidents({ status: 'active', sort: 'severity', limit: 5 }),
      ]).then(([stats, urgent]) => ({ stats, urgent: urgent.items })),
    'dashboard',
  );

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { stats, urgent } = data;
  const severityRows = SEVERITIES.map((s) => ({
    key: s,
    label: `${s} · ${SEVERITY_LABELS[s]}`,
    value: stats.activeBySeverity[s],
    className: `sev-${s.toLowerCase()}`,
    to: `/incidents?status=active&severity=${s}`,
  }));
  const statusRows = STATUSES.map((s) => ({
    key: s,
    label: STATUS_LABELS[s],
    value: stats.byStatus[s],
    className: `status-${s}`,
    to: `/incidents?status=${s}`,
  }));

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Hi {user.name.split(' ')[0]}</h1>
          <p className="muted">
            {stats.active === 0
              ? 'All clear. No active incidents.'
              : `${stats.active} active incident${stats.active === 1 ? '' : 's'} right now.`}
          </p>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard label="Active incidents" value={stats.active} to="/incidents?status=active" />
        <StatCard
          label="Critical (SEV1) active"
          value={stats.activeBySeverity.SEV1}
          tone={stats.activeBySeverity.SEV1 > 0 ? 'stat-danger' : ''}
          to="/incidents?status=active&severity=SEV1"
        />
        <StatCard
          label="Assigned to me"
          value={stats.assignedToMe}
          to="/incidents?status=active&assignee=me"
        />
        <StatCard
          label="Mean time to resolve"
          value={formatDuration(stats.mttrMinutes)}
          hint={`across ${stats.resolvedCount} resolved`}
        />
      </div>

      <div className="dashboard-grid">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Needs attention</h2>
            <Link to="/incidents?status=active&sort=severity" className="link-sm">
              View all →
            </Link>
          </div>
          {urgent.length === 0 ? (
            <EmptyState title="Nothing active">
              <p className="muted">When something breaks, report it and it will show up here.</p>
            </EmptyState>
          ) : (
            <ul className="incident-list compact">
              {urgent.map((incident) => (
                <IncidentRow key={incident.id} incident={incident} />
              ))}
            </ul>
          )}
        </section>

        <div className="dashboard-side">
          <BarList
            title="Active by severity"
            rows={severityRows}
            max={Math.max(...severityRows.map((r) => r.value))}
          />
          <BarList
            title="All incidents by status"
            rows={statusRows}
            max={Math.max(...statusRows.map((r) => r.value))}
          />
        </div>
      </div>
    </div>
  );
}
