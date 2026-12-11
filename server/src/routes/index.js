import { Router } from 'express';
import { sendSuccess } from '../utils/response.js';
import { requireAuth } from '../middleware/auth.js';
import { getStats } from '../controllers/stats.controller.js';
import { listUsers } from '../controllers/users.controller.js';
import authRoutes from './auth.routes.js';
import incidentRoutes from './incidents.routes.js';

const router = Router();

router.get('/health', (req, res) => {
  sendSuccess(res, { status: 'ok', uptime: Math.round(process.uptime()) });
});

router.use('/auth', authRoutes);
router.use('/incidents', incidentRoutes);
router.get('/stats', requireAuth, getStats);
router.get('/users', requireAuth, listUsers);

export default router;
