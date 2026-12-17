import { Router } from 'express';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';
import { adminDashboard, childDashboard, parentDashboard, redeemReward, rewardsOverview, teacherDashboard } from '../controllers/dashboardApiController.js';

const router = Router();

router.get('/child/:id', authenticateToken, requireRole('Parent', 'Teacher', 'Admin'), childDashboard);
router.get('/parent', authenticateToken, requireRole('Parent', 'Admin'), parentDashboard);
router.get('/teacher', authenticateToken, requireRole('Teacher', 'Admin'), teacherDashboard);
router.get('/admin', authenticateToken, requireRole('Admin'), adminDashboard);
router.get('/rewards', authenticateToken, requireRole('Parent', 'Admin'), rewardsOverview);
router.post('/rewards/redeem', authenticateToken, requireRole('Parent', 'Admin'), redeemReward);

export default router;