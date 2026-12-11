import mongoose from 'mongoose';
import { STATUSES, UPDATE_TYPES } from '../constants/incident.js';
import { toJSONOptions } from './toJSON.js';

const { ObjectId } = mongoose.Schema.Types;

/**
 * One entry in an incident's timeline: a comment, a status change, or the
 * "incident reported" entry. Stored in its own collection (not embedded in the
 * incident) so long-running incidents don't grow one document without limit.
 */
const incidentUpdateSchema = new mongoose.Schema(
  {
    incident: { type: ObjectId, ref: 'Incident', required: true },
    author: { type: ObjectId, ref: 'User', required: true },
    type: { type: String, enum: UPDATE_TYPES, required: true },
    message: { type: String, trim: true, maxlength: 2000, default: '' },
    fromStatus: { type: String, enum: [...STATUSES, null], default: null },
    toStatus: { type: String, enum: [...STATUSES, null], default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false }, toJSON: toJSONOptions },
);

incidentUpdateSchema.index({ incident: 1, createdAt: 1 });

export const IncidentUpdate = mongoose.model('IncidentUpdate', incidentUpdateSchema);
