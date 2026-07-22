import { Router } from 'express';
import { getProjectAnalytics, getDashboardAnalytics } from '../controllers/analyticsController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/project/:projectId', getProjectAnalytics);
router.get('/dashboard', getDashboardAnalytics);

export default router;
