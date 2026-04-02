// routes/v1/dashboardRoutes.js
import express from 'express';
import { getDashboardStats } from '../../controllers/dashboardController.js';
import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { requireRole } from '../../middlewares/roleMiddleware.js';

const router = express.Router();

// Get dashboard stats (admin only)
router.get('/stats', authMiddleware, requireRole('admin'), getDashboardStats);

export default router;

