import { Router } from 'express';
import { sendSuccess } from '../utils/response.js';
import authRoutes from './auth.routes.js';

const router = Router();

router.get('/health', (req, res) => {
  sendSuccess(res, { status: 'ok', uptime: Math.round(process.uptime()) });
});

router.use('/auth', authRoutes);

export default router;
