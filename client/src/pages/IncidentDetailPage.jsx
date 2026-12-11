import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as incidentsApi from '../api/incidents.js';
import { getErrorMessage } from '../api/client.js';
import { useAsync } from '../hooks/useAsync.js';
import { Person } from '../components/Avatar.jsx';
import { SeverityBadge, StatusBadge } from '../components/Badges.jsx';
import { Alert, ErrorState, Spinner } from '../components/Feedback.jsx';
import { StatusActions } from '../components/StatusActions.jsx';
import { Timeline } from '../components/Timeline.jsx';
import { SEVERITY_LABELS } from '../utils/constants.js';
import { formatDateTime, formatDuration, minutesBetween } from '../utils/format.js';
import { NotFoundPage } from './NotFoundPage.jsx';

function DeleteButton({ onDelete }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete();
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleting(false);
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        className="btn btn-ghost btn-danger-text"
        onClick={() => setConfirming(true)}
      >
        Delete
      </button>
    );
  }
  return (
    <div className="confirm-inline">
      <Alert>{error}</Alert>
      <span>Delete this incident and its timeline?</span>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => setConfirming(false)}
        disabled={deleting}
      >
        Cancel
      </button>
      <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
        {deleting ? 'Deleting…' : 'Yes, delete'}
      </button>
    </div>
  );
}

export function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data, error, loading, reload, setData } = useAsync(
    () =>
      Promise.all([incidentsApi.getIncident(id), incidentsApi.listUpdates(id)]).then(
        ([incident, updates]) => ({ incident, updates }),
      ),
    id,
  );

  if (error?.response?.status === 404 || error?.response?.status === 400) {
    return <NotFoundPage message="This incident doesn't exist or was deleted." />;
  }
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !data) return <Spinner />;

  const { incident, updates } = data;
  const { permissions } = incident;
  const resolved = incident.status === 'resolved';

  async function handleStatusChange(body) {
    await incidentsApi.changeStatus(id, body);
    // Refetch so the incident, its permissions/allowed transitions and the timeline all stay consistent.
    await reload();
  }

  async function handleComment(message) {
    const entry = await incidentsApi.addComment(id, message);
    setData((d) => ({ ...d, updates: [...d.updates, entry] }));
  }

  async function handleDelete() {
    await incidentsApi.deleteIncident(id);
    navigate('/incidents', { replace: true });
  }

  return (
    <div className="page">
      <Link to="/incidents" className="back-link">
        ← All incidents
      </Link>

      <div className={`card incident-header sev-edge-${incident.severity.toLowerCase()}`}>
        <div className="incident-header-top">
          <div className="incident-row-badges">
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
            <span className="service-tag">{incident.service}</span>
          </div>
          <div className="incident-header-actions">
            {permissions.canEdit && (
              <Link to={`/incidents/${id}/edit`} className="btn btn-secondary btn-sm">
                Edit
              </Link>
            )}
            {permissions.canDelete && <DeleteButton onDelete={handleDelete} />}
          </div>
        </div>

        <h1 className="incident-title">{incident.title}</h1>

        <dl className="meta-grid">
          <div>
            <dt>Severity</dt>
            <dd>
              {incident.severity} · {SEVERITY_LABELS[incident.severity]}
            </dd>
          </div>
          <div>
            <dt>Reporter</dt>
            <dd>
              <Person user={incident.reporter} fallback="Deleted user" />
            </dd>
          </div>
          <div>
            <dt>Assignee</dt>
            <dd>
              <Person user={incident.assignee} />
            </dd>
          </div>
          <div>
            <dt>Reported</dt>
            <dd>{formatDateTime(incident.createdAt)}</dd>
          </div>
          <div>
            <dt>{resolved ? 'Time to resolve' : 'Open for'}</dt>
            <dd>
              {formatDuration(
                minutesBetween(incident.createdAt, resolved ? incident.resolvedAt : undefined),
              )}
            </dd>
          </div>
        </dl>

        <p className="incident-description">{incident.description}</p>

        <div className="incident-workflow">
          {permissions.canChangeStatus ? (
            <StatusActions
              key={incident.status}
              allowedTransitions={incident.allowedTransitions}
              onChangeStatus={handleStatusChange}
            />
          ) : (
            <p className="muted small">Only the reporter or assignee can change the status.</p>
          )}
        </div>
      </div>

      {incident.postmortem && (
        <section className="card postmortem">
          <h2 className="card-title">Postmortem</h2>
          <p>{incident.postmortem}</p>
        </section>
      )}

      <Timeline entries={updates} onComment={handleComment} />
    </div>
  );
}
