import { Router } from 'express';
import { deployProject, configurePlugin } from '../controllers/pluginController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/project/:projectId/deploy', deployProject);
router.post('/project/:projectId/configure', configurePlugin);

export default router;
