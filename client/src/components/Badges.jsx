import { SEVERITY_HELP, STATUS_LABELS } from '../utils/constants.js';

export function SeverityBadge({ severity }) {
  return (
    <span className={`badge sev sev-${severity.toLowerCase()}`} title={SEVERITY_HELP[severity]}>
      {severity}
    </span>
  );
}

export function StatusBadge({ status }) {
  return (
    <span className={`badge status status-${status}`}>
      <span className="dot" aria-hidden="true" />
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
