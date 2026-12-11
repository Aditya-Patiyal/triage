import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import * as incidentsApi from '../api/incidents.js';
import { useAsync } from '../hooks/useAsync.js';
import { ErrorState, Spinner } from '../components/Feedback.jsx';
import { IncidentForm } from '../components/IncidentForm.jsx';
import { NotFoundPage } from './NotFoundPage.jsx';

export function NewIncidentPage() {
  const navigate = useNavigate();
  const { data: users, error, reload } = useAsync(() => incidentsApi.listUsers(), 'users');

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!users) return <Spinner />;

  return (
    <div className="page page-narrow">
      <Link to="/incidents" className="back-link">
        ← All incidents
      </Link>
      <h1>Report an incident</h1>
      <p className="muted">
        Capture what you know now. You can add updates on the timeline as you learn more.
      </p>
      <IncidentForm
        users={users}
        submitLabel="Report incident"
        onCancel={() => navigate(-1)}
        onSubmit={async (body) => {
          const created = await incidentsApi.createIncident(body);
          navigate(`/incidents/${created.id}`);
        }}
      />
    </div>
  );
}

export function EditIncidentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error, reload } = useAsync(
    () =>
      Promise.all([incidentsApi.getIncident(id), incidentsApi.listUsers()]).then(
        ([incident, users]) => ({ incident, users }),
      ),
    id,
  );

  if (error?.response?.status === 404 || error?.response?.status === 400) return <NotFoundPage />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <Spinner />;

  const { incident, users } = data;
  // The API would reject the save anyway (403); don't show a form the user can't submit.
  if (!incident.permissions.canEdit) return <Navigate to={`/incidents/${id}`} replace />;

  return (
    <div className="page page-narrow">
      <Link to={`/incidents/${id}`} className="back-link">
        ← Back to incident
      </Link>
      <h1>Edit incident</h1>
      <IncidentForm
        users={users}
        submitLabel="Save changes"
        initialValues={{
          title: incident.title,
          description: incident.description,
          severity: incident.severity,
          service: incident.service,
          assignee: incident.assignee?.id ?? '',
        }}
        onCancel={() => navigate(`/incidents/${id}`)}
        onSubmit={async (body) => {
          await incidentsApi.updateIncident(id, body);
          navigate(`/incidents/${id}`);
        }}
      />
    </div>
  );
}
