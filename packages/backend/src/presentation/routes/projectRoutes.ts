import { Router } from 'express';
import { createProject, getProjects, getProject, deleteProject } from '../controllers/projectController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/', createProject);
router.get('/', getProjects);
router.get('/:projectId', getProject);
router.delete('/:projectId', deleteProject);

export default router;
