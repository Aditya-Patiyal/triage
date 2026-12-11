import { Incident } from '../models/Incident.js';
import { SEVERITIES, STATUSES } from '../constants/incident.js';
import { sendSuccess } from '../utils/response.js';

// Turns [{ _id: 'open', count: 3 }] into { open: 3, investigating: 0, ... } with zero defaults.
const toCounts = (keys, rows) =>
  Object.fromEntries(keys.map((k) => [k, rows.find((r) => r._id === k)?.count ?? 0]));

/**
 * Dashboard numbers, computed in ONE aggregation using $facet
 * (several independent pipelines over the same collection, one round trip).
 */
export async function getStats(req, res) {
  const [result] = await Incident.aggregate([
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        activeBySeverity: [
          { $match: { status: { $ne: 'resolved' } } },
          { $group: { _id: '$severity', count: { $sum: 1 } } },
        ],
        resolution: [
          { $match: { status: 'resolved', resolvedAt: { $ne: null } } },
          {
            $group: {
              _id: null,
              avgMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } },
              count: { $sum: 1 },
            },
          },
        ],
        assignedToMe: [
          // $match in aggregations does not auto-cast, so use the ObjectId from req.user directly.
          { $match: { assignee: req.user._id, status: { $ne: 'resolved' } } },
          { $count: 'count' },
        ],
      },
    },
  ]);

  const byStatus = toCounts(STATUSES, result.byStatus);
  const resolution = result.resolution[0];

  sendSuccess(res, {
    total: Object.values(byStatus).reduce((a, b) => a + b, 0),
    active: byStatus.open + byStatus.investigating + byStatus.monitoring,
    byStatus,
    activeBySeverity: toCounts(SEVERITIES, result.activeBySeverity),
    assignedToMe: result.assignedToMe[0]?.count ?? 0,
    // Mean time to resolve, in minutes (null until something has been resolved).
    mttrMinutes: resolution ? Math.round(resolution.avgMs / 60_000) : null,
    resolvedCount: resolution?.count ?? 0,
  });
}
