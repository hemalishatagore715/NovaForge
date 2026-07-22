import { Router } from 'express';
import { explainCode, debugCode, generateCode, generateSystemDesign, generateAlgorithm } from '../controllers/aiController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/explain', explainCode);
router.post('/debug', debugCode);
router.post('/generate', generateCode);
router.post('/design', generateSystemDesign);
router.post('/algorithm', generateAlgorithm);

export default router;
