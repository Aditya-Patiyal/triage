import { useEffect, useRef, useState } from 'react';
import { SEVERITIES, SEVERITY_LABELS, STATUSES, STATUS_LABELS } from '../utils/constants.js';

/**
 * A text input that reports changes 300ms after the user stops typing,
 * so search doesn't fire a request on every keystroke.
 *
 * `lastSent` tracks the value we reported. When `value` (from the URL) changes,
 * we only copy it into the box if it's NOT our own echo, e.g. after the back
 * button or "Clear filters". Otherwise a slow echo could overwrite what the user
 * is still typing.
 */
function DebouncedInput({ value, onDebouncedChange, delay = 300, ...props }) {
  const [text, setText] = useState(value);
  const lastSent = useRef(value);

  useEffect(() => {
    if (value !== lastSent.current) {
      lastSent.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => {
    if (text === lastSent.current) return undefined;
    const timer = setTimeout(() => {
      lastSent.current = text;
      onDebouncedChange(text);
    }, delay);
    return () => clearTimeout(timer);
  }, [text, delay, onDebouncedChange]);

  return <input {...props} value={text} onChange={(e) => setText(e.target.value)} />;
}

/** Filters are controlled by the parent, which keeps them in the URL. */
export function IncidentFilters({ filters, onChange }) {
  const set = (key) => (e) => onChange({ [key]: e.target.value });

  return (
    <div className="filters" role="search">
      <DebouncedInput
        type="search"
        className="filter-search"
        aria-label="Search incident titles"
        placeholder="Search titles…"
        value={filters.q}
        onDebouncedChange={(q) => onChange({ q })}
      />
      <select aria-label="Status" value={filters.status} onChange={set('status')}>
        <option value="active">Active (not resolved)</option>
        <option value="all">All statuses</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      <select aria-label="Severity" value={filters.severity} onChange={set('severity')}>
        <option value="">All severities</option>
        {SEVERITIES.map((s) => (
          <option key={s} value={s}>
            {s} · {SEVERITY_LABELS[s]}
          </option>
        ))}
      </select>
      <DebouncedInput
        className="filter-service"
        aria-label="Service"
        placeholder="Service"
        value={filters.service}
        onDebouncedChange={(service) => onChange({ service })}
      />
      <select aria-label="Sort" value={filters.sort} onChange={set('sort')}>
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
        <option value="severity">Most severe first</option>
      </select>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={filters.assignee === 'me'}
          onChange={(e) => onChange({ assignee: e.target.checked ? 'me' : '' })}
        />
        Assigned to me
      </label>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={filters.reporter === 'me'}
          onChange={(e) => onChange({ reporter: e.target.checked ? 'me' : '' })}
        />
        Reported by me
      </label>
    </div>
  );
}
