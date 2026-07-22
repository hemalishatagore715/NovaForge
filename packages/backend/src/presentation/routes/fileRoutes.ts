import { Router } from 'express';
import { getProjectFiles, getFileContent, createFileNode, updateFileNode, deleteFileNode } from '../controllers/fileController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// Project files index
router.get('/project/:projectId', getProjectFiles);

// Single file operations
router.get('/:fileId', getFileContent);
router.post('/', createFileNode);
router.put('/:fileId', updateFileNode);
router.delete('/:fileId', deleteFileNode);

export default router;
