import { z } from 'zod';
import { SEVERITIES, STATUSES, POSTMORTEM_MIN_LENGTH } from '../constants/incident.js';
import { objectId, optionalQuery } from './common.js';

const title = z
  .string('Title is required')
  .trim()
  .min(5, 'Title must be at least 5 characters')
  .max(120, 'Title must be at most 120 characters');

const description = z
  .string('Description is required')
  .trim()
  .min(10, 'Description must be at least 10 characters')
  .max(5000, 'Description must be at most 5000 characters');

const severity = z.enum(SEVERITIES, `Severity must be one of ${SEVERITIES.join(', ')}`);

const service = z
  .string('Service is required')
  .trim()
  .toLowerCase()
  .min(2, 'Service must be at least 2 characters')
  .max(50, 'Service must be at most 50 characters')
  .regex(/^[a-z0-9][a-z0-9-_ ]*$/, 'Service may only contain letters, numbers, spaces, - and _');

// null = explicitly unassigned
const assignee = objectId.nullable();

export const createIncidentSchema = z.object({
  title,
  description,
  severity,
  service,
  assignee: assignee.optional(),
});

// Status is deliberately NOT editable here: it can only change through the workflow endpoint.
export const updateIncidentSchema = z
  .object({
    title: title.optional(),
    description: description.optional(),
    severity: severity.optional(),
    service: service.optional(),
    assignee: assignee.optional(),
  })
  .refine((body) => Object.keys(body).length > 0, 'Provide at least one field to update');

export const changeStatusSchema = z
  .object({
    status: z.enum(STATUSES, `Status must be one of ${STATUSES.join(', ')}`),
    postmortem: z.string().trim().max(5000).optional(),
    note: z.string().trim().max(1000, 'Note must be at most 1000 characters').optional(),
  })
  .superRefine((body, ctx) => {
    if (body.status === 'resolved' && (body.postmortem ?? '').length < POSTMORTEM_MIN_LENGTH) {
      ctx.addIssue({
        code: 'custom',
        path: ['postmortem'],
        message: `A postmortem summary of at least ${POSTMORTEM_MIN_LENGTH} characters is required to resolve an incident`,
      });
    }
  });

export const listIncidentsQuerySchema = z.object({
  // "active" = anything not resolved (the default view of the list page)
  status: optionalQuery(z.enum([...STATUSES, 'active'])),
  severity: optionalQuery(z.enum(SEVERITIES)),
  service: optionalQuery(z.string().trim().toLowerCase().max(50)),
  q: optionalQuery(z.string().trim().max(100)),
  assignee: optionalQuery(z.union([z.literal('me'), objectId])),
  reporter: optionalQuery(z.literal('me', 'Reporter filter only supports "me"')),
  sort: optionalQuery(z.enum(['newest', 'oldest', 'severity'])).default('newest'),
  page: optionalQuery(z.coerce.number().int().min(1)).default(1),
  limit: optionalQuery(z.coerce.number().int().min(1).max(50)).default(10),
});

export const createCommentSchema = z.object({
  message: z
    .string('Message is required')
    .trim()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message must be at most 2000 characters'),
});
