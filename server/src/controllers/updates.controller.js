import { Incident } from '../models/Incident.js';
import { IncidentUpdate } from '../models/IncidentUpdate.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';

async function assertIncidentExists(id) {
  if (!(await Incident.exists({ _id: id }))) throw ApiError.notFound('Incident not found');
}

/** Timeline for an incident, oldest first. */
export async function listUpdates(req, res) {
  const { id } = req.valid.params;
  await assertIncidentExists(id);

  const updates = await IncidentUpdate.find({ incident: id })
    .sort({ createdAt: 1, _id: 1 })
    .populate('author', 'name email');
  sendSuccess(res, updates);
}

/** Any signed-in teammate can comment on an incident. */
export async function addComment(req, res) {
  const { id } = req.valid.params;
  await assertIncidentExists(id);

  const update = await IncidentUpdate.create({
    incident: id,
    author: req.user._id,
    type: 'comment',
    message: req.valid.body.message,
  });
  await update.populate('author', 'name email');
  sendSuccess(res, update, 201);
}
