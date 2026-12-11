/** Severity levels, most to least severe. String order == severity order (SEV1 < SEV2 ...). */
export const SEVERITIES = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];

export const STATUSES = ['open', 'investigating', 'monitoring', 'resolved'];

/**
 * The incident lifecycle. Each status lists the statuses it may move to.
 *
 *   open -> investigating -> monitoring -> resolved
 *     \__________________\______________/   |
 *                                            v
 *                                  (reopen) open
 *
 * - "open -> resolved" covers false alarms (still requires a postmortem).
 * - "monitoring -> investigating" covers a fix that didn't hold.
 */
export const STATUS_TRANSITIONS = Object.freeze({
  open: ['investigating', 'resolved'],
  investigating: ['monitoring', 'resolved'],
  monitoring: ['investigating', 'resolved'],
  resolved: ['open'],
});

export function canTransition(from, to) {
  return STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

/** Timeline entry types. */
export const UPDATE_TYPES = ['created', 'comment', 'status_change'];

export const POSTMORTEM_MIN_LENGTH = 20;
