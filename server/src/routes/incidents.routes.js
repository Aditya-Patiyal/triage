import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import {
  createIncidentSchema,
  updateIncidentSchema,
  changeStatusSchema,
  listIncidentsQuerySchema,
  createCommentSchema,
} from '../validators/incident.validators.js';
import {
  listIncidents,
  createIncident,
  getIncident,
  updateIncident,
  changeStatus,
  deleteIncident,
} from '../controllers/incidents.controller.js';
import { listUpdates, addComment } from '../controllers/updates.controller.js';

const router = Router();

router.use(requireAuth);

router
  .route('/')
  .get(validate({ query: listIncidentsQuerySchema }), listIncidents)
  .post(validate({ body: createIncidentSchema }), createIncident);

router
  .route('/:id')
  .get(validate({ params: idParamSchema }), getIncident)
  .patch(validate({ params: idParamSchema, body: updateIncidentSchema }), updateIncident)
  .delete(validate({ params: idParamSchema }), deleteIncident);

router.patch(
  '/:id/status',
  validate({ params: idParamSchema, body: changeStatusSchema }),
  changeStatus,
);

router
  .route('/:id/updates')
  .get(validate({ params: idParamSchema }), listUpdates)
  .post(validate({ params: idParamSchema, body: createCommentSchema }), addComment);

export default router;
