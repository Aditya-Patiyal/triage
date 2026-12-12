import { Incident } from '../models/Incident.js';
import { IncidentUpdate } from '../models/IncidentUpdate.js';
import { User } from '../models/User.js';
import { canTransition, STATUS_TRANSITIONS } from '../constants/incident.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';
import { escapeRegex } from '../utils/regex.js';

const POPULATE_PEOPLE = [
  { path: 'reporter', select: 'name email' },
  { path: 'assignee', select: 'name email' },
];

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  // 'SEV1' < 'SEV2' alphabetically, so ascending severity = most severe first.
  severity: { severity: 1, createdAt: -1 },
};

/* ----------------------------- helpers ----------------------------- */

// Works whether the reference is populated (a document) or a raw ObjectId.
const refId = (ref) => ref?._id ?? ref;
const isSameUser = (ref, user) => Boolean(ref) && refId(ref).equals(user._id);

const isReporter = (incident, user) => isSameUser(incident.reporter, user);
const isParticipant = (incident, user) =>
  isReporter(incident, user) || isSameUser(incident.assignee, user);

async function findIncidentOr404(id) {
  const incident = await Incident.findById(id).populate(POPULATE_PEOPLE);
  if (!incident) throw ApiError.notFound('Incident not found');
  return incident;
}

async function assertAssigneeExists(assigneeId) {
  if (assigneeId && !(await User.exists({ _id: assigneeId }))) {
    throw ApiError.badRequest('Validation failed', [
      { field: 'assignee', message: 'Assignee does not exist' },
    ]);
  }
}

/* ---------------------------- handlers ----------------------------- */

export async function listIncidents(req, res) {
  const { status, severity, service, q, assignee, reporter, sort, page, limit } = req.valid.query;

  const filter = {};
  if (status === 'active') filter.status = { $ne: 'resolved' };
  else if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (service) filter.service = service;
  if (q) filter.title = { $regex: escapeRegex(q), $options: 'i' };
  if (assignee) filter.assignee = assignee === 'me' ? req.user._id : assignee;
  if (reporter === 'me') filter.reporter = req.user._id;

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(POPULATE_PEOPLE),
    Incident.countDocuments(filter),
  ]);

  sendSuccess(res, items, 200, {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}

export async function createIncident(req, res) {
  const { assignee, ...fields } = req.valid.body;
  await assertAssigneeExists(assignee);

  const incident = await Incident.create({
    ...fields,
    assignee: assignee ?? null,
    reporter: req.user._id,
  });
  await IncidentUpdate.create({
    incident: incident._id,
    author: req.user._id,
    type: 'created',
    toStatus: 'open',
  });

  await incident.populate(POPULATE_PEOPLE);
  sendSuccess(res, incident, 201);
}

export async function getIncident(req, res) {
  const incident = await findIncidentOr404(req.valid.params.id);
  sendSuccess(res, {
    ...incident.toJSON(),
    // Tell the client which actions this user may take, so the UI and API agree on permissions.
    permissions: {
      canEdit: isParticipant(incident, req.user),
      canChangeStatus: isParticipant(incident, req.user),
      canDelete: isReporter(incident, req.user),
    },
    allowedTransitions: STATUS_TRANSITIONS[incident.status],
  });
}

export async function updateIncident(req, res) {
  const incident = await findIncidentOr404(req.valid.params.id);
  if (!isParticipant(incident, req.user)) {
    throw ApiError.forbidden('Only the reporter or assignee can edit this incident');
  }

  const changes = req.valid.body;
  if (changes.assignee !== undefined) await assertAssigneeExists(changes.assignee);

  incident.set(changes);
  await incident.save();
  await incident.populate(POPULATE_PEOPLE);
  sendSuccess(res, incident);
}

export async function changeStatus(req, res) {
  const incident = await findIncidentOr404(req.valid.params.id);
  if (!isParticipant(incident, req.user)) {
    throw ApiError.forbidden('Only the reporter or assignee can change the status');
  }

  const { status: to, postmortem, note } = req.valid.body;
  const from = incident.status;

  if (from === to) throw ApiError.conflict(`Incident is already ${to}`);
  if (!canTransition(from, to)) {
    throw ApiError.conflict(`Cannot move an incident from "${from}" to "${to}"`, {
      allowed: STATUS_TRANSITIONS[from],
    });
  }

  const changes = { status: to };
  if (to === 'resolved') {
    changes.postmortem = postmortem;
    changes.resolvedAt = new Date();
  } else if (from === 'resolved') {
    changes.resolvedAt = null; // reopened
  }

  // Optimistic concurrency: only apply if the status is still what we validated against.
  // If two people change the status at the same moment, the second one gets a 409
  // instead of silently overwriting the first.
  const updated = await Incident.findOneAndUpdate(
    { _id: incident._id, status: from },
    { $set: changes },
    { returnDocument: 'after', runValidators: true },
  ).populate(POPULATE_PEOPLE);

  if (!updated) {
    throw ApiError.conflict(
      'This incident was just updated by someone else. Refresh and try again.',
    );
  }

  await IncidentUpdate.create({
    incident: incident._id,
    author: req.user._id,
    type: 'status_change',
    fromStatus: from,
    toStatus: to,
    message: note ?? '',
  });

  sendSuccess(res, updated);
}

export async function deleteIncident(req, res) {
  const incident = await findIncidentOr404(req.valid.params.id);
  if (!isReporter(incident, req.user)) {
    throw ApiError.forbidden('Only the reporter can delete this incident');
  }

  await IncidentUpdate.deleteMany({ incident: incident._id });
  await incident.deleteOne();
  sendSuccess(res, { id: incident.id });
}
