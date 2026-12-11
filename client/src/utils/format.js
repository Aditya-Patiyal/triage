/** 0 -> "0m", 45 -> "45m", 135 -> "2h 15m", 1500 -> "1d 1h" */
export function formatDuration(totalMinutes) {
  if (totalMinutes == null || Number.isNaN(totalMinutes)) return '—';
  const minutes = Math.max(0, Math.round(totalMinutes));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;

  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  return `${mins}m`;
}

/** Minutes between two dates (end defaults to now). */
export function minutesBetween(start, end = new Date()) {
  return (new Date(end).getTime() - new Date(start).getTime()) / 60_000;
}

/** "just now", "5m ago", "3h ago", "2d ago", then a short date. */
export function timeAgo(date, now = new Date()) {
  const minutes = minutesBetween(date, now);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${Math.floor(minutes)}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  if (minutes < 1440 * 7) return `${Math.floor(minutes / 1440)}d ago`;
  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatDateTime(date) {
  return new Date(date).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** "Alice Chen" -> "AC" */
export function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}
