import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listIncidents } from '../api/incidents.js';
import { useAsync } from '../hooks/useAsync.js';
import { EmptyState, ErrorState, Spinner } from '../components/Feedback.jsx';
import { IncidentFilters } from '../components/IncidentFilters.jsx';
import { IncidentRow } from '../components/IncidentRow.jsx';
import { Pagination } from '../components/Pagination.jsx';

const DEFAULTS = {
  status: 'active',
  severity: '',
  service: '',
  q: '',
  assignee: '',
  reporter: '',
  sort: 'newest',
};
const PAGE_SIZE = 10;

/**
 * Filters live in the URL (?status=active&severity=SEV1...), so a filtered view
 * can be bookmarked or shared, and the back button works as expected.
 */
export function IncidentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = Object.fromEntries(
    Object.entries(DEFAULTS).map(([key, fallback]) => [key, searchParams.get(key) ?? fallback]),
  );
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const updateParams = useCallback(
    (changes, { resetPage = true } = {}) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(changes)) {
          // Keep URLs short: drop values that equal the default.
          if (value === '' || value === DEFAULTS[key]) next.delete(key);
          else next.set(key, String(value));
        }
        if (resetPage) next.delete('page');
        return next;
      });
    },
    [setSearchParams],
  );

  const queryKey = searchParams.toString();
  const { data, error, loading, reload } = useAsync(
    () =>
      listIncidents({
        ...filters,
        status: filters.status === 'all' ? '' : filters.status,
        page,
        limit: PAGE_SIZE,
      }),
    queryKey,
  );

  const hasFilters = Object.keys(DEFAULTS).some((key) => searchParams.has(key));

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Incidents</h1>
          <p className="muted">{data ? `${data.meta.total} matching` : ' '}</p>
        </div>
        <Link to="/incidents/new" className="btn btn-primary">
          + Report incident
        </Link>
      </div>

      <IncidentFilters filters={filters} onChange={updateParams} />

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <Spinner />
      ) : data.items.length === 0 ? (
        <EmptyState title="No incidents match these filters">
          {hasFilters && (
            <button type="button" className="btn btn-secondary" onClick={() => setSearchParams({})}>
              Clear filters
            </button>
          )}
        </EmptyState>
      ) : (
        <>
          <ul className={`incident-list${loading ? ' is-refreshing' : ''}`} aria-busy={loading}>
            {data.items.map((incident) => (
              <IncidentRow key={incident.id} incident={incident} />
            ))}
          </ul>
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            total={data.meta.total}
            onPageChange={(p) => updateParams({ page: p === 1 ? '' : p }, { resetPage: false })}
          />
        </>
      )}
    </div>
  );
}
