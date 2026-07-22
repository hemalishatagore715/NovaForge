import { Router } from 'express';
import { runCode } from '../controllers/executionController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/', runCode);

export default router;
