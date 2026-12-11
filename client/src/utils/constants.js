// Mirrors server/src/constants/incident.js. The server is the source of truth and
// re-validates everything; these exist so the UI can render labels and hide invalid options.

export const SEVERITIES = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];

export const SEVERITY_LABELS = {
  SEV1: 'Critical',
  SEV2: 'Major',
  SEV3: 'Minor',
  SEV4: 'Low',
};

export const SEVERITY_HELP = {
  SEV1: 'Critical: outage or data loss affecting most users',
  SEV2: 'Major: key feature broken for many users',
  SEV3: 'Minor: degraded experience, workaround exists',
  SEV4: 'Low: cosmetic or very limited impact',
};

export const STATUSES = ['open', 'investigating', 'monitoring', 'resolved'];

export const STATUS_LABELS = {
  open: 'Open',
  investigating: 'Investigating',
  monitoring: 'Monitoring',
  resolved: 'Resolved',
};

/** Button text for moving INTO a status. */
export const TRANSITION_ACTIONS = {
  investigating: 'Start investigating',
  monitoring: 'Fix deployed, monitor',
  resolved: 'Resolve',
  open: 'Reopen',
};

export const POSTMORTEM_MIN_LENGTH = 20;
