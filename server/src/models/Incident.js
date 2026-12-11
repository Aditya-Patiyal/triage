import mongoose from 'mongoose';
import { SEVERITIES, STATUSES } from '../constants/incident.js';
import { toJSONOptions } from './toJSON.js';

const { ObjectId } = mongoose.Schema.Types;

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    severity: { type: String, enum: SEVERITIES, required: true },
    // Normalised to lowercase so "Payments" and "payments" filter as the same service.
    service: { type: String, required: true, trim: true, lowercase: true, maxlength: 50 },
    status: { type: String, enum: STATUSES, default: 'open' },
    reporter: { type: ObjectId, ref: 'User', required: true },
    assignee: { type: ObjectId, ref: 'User', default: null },
    postmortem: { type: String, trim: true, maxlength: 5000, default: '' },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true, toJSON: toJSONOptions },
);

// Indexes match the list page's most common queries: filter by status/severity, newest first.
incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ service: 1 });
incidentSchema.index({ assignee: 1, status: 1 });
incidentSchema.index({ createdAt: -1 });

export const Incident = mongoose.model('Incident', incidentSchema);
