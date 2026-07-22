import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth';
import FileNode from '../../infrastructure/db/models/FileNode';
import Project from '../../infrastructure/db/models/Project';

// Helper to escape regex chars
const escapeRegExp = (string: string) => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// Check if user has access to the project
const hasProjectAccess = async (projectId: string, userId: string): Promise<boolean> => {
  const project = await Project.findOne({
    _id: new mongoose.Types.ObjectId(projectId),
    userId: new mongoose.Types.ObjectId(userId)
  });
  return !!project;
};

export const getProjectFiles = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ success: false, error: { message: 'Unauthorized', code: 'UNAUTHORIZED' } });
    }

    if (!(await hasProjectAccess(projectId, userId))) {
      return res.status(403).json({ success: false, error: { message: 'Forbidden. Access to project denied.', code: 'FORBIDDEN' } });
    }

    // Retrieve file metadata. Exclude file content to keep list response small.
    const files = await FileNode.find({ projectId: new mongoose.Types.ObjectId(projectId) })
      .select('-content')
      .sort({ type: 1, name: 1 }); // Folders first, alphabetical

    return res.status(200).json({
      success: true,
      data: files
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to fetch files', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};

export const getFileContent = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { fileId } = req.params;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ success: false, error: { message: 'Unauthorized', code: 'UNAUTHORIZED' } });
    }

    const file = await FileNode.findById(fileId);
    if (!file) {
      return res.status(404).json({ success: false, error: { message: 'File not found', code: 'NOT_FOUND' } });
    }

    if (!(await hasProjectAccess(file.projectId.toString(), userId))) {
      return res.status(403).json({ success: false, error: { message: 'Forbidden', code: 'FORBIDDEN' } });
    }

    return res.status(200).json({
      success: true,
      data: file
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to fetch file content', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};

export const createFileNode = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { projectId, name, path, type, content, parentId } = req.body;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ success: false, error: { message: 'Unauthorized', code: 'UNAUTHORIZED' } });
    }

    if (!projectId || !name || !path || !type) {
      return res.status(400).json({ success: false, error: { message: 'Missing required parameters', code: 'VALIDATION_ERROR' } });
    }

    if (!(await hasProjectAccess(projectId, userId))) {
      return res.status(403).json({ success: false, error: { message: 'Forbidden', code: 'FORBIDDEN' } });
    }

    const existingNode = await FileNode.findOne({ projectId, path });
    if (existingNode) {
      return res.status(400).json({ success: false, error: { message: 'Path already exists', code: 'PATH_ALREADY_EXISTS' } });
    }

    const fileNode = new FileNode({
      projectId: new mongoose.Types.ObjectId(projectId),
      name,
      path,
      type,
      content: type === 'file' ? (content || '') : undefined,
      parentId: parentId ? new mongoose.Types.ObjectId(parentId) : null,
      size: type === 'file' ? (content ? Buffer.byteLength(content, 'utf8') : 0) : 0
    });

    await fileNode.save();

    return res.status(201).json({
      success: true,
      data: fileNode
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to create file node', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};

export const updateFileNode = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { fileId } = req.params;
    const { content, name, path } = req.body;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ success: false, error: { message: 'Unauthorized', code: 'UNAUTHORIZED' } });
    }

    const file = await FileNode.findById(fileId);
    if (!file) {
      return res.status(404).json({ success: false, error: { message: 'File not found', code: 'NOT_FOUND' } });
    }

    if (!(await hasProjectAccess(file.projectId.toString(), userId))) {
      return res.status(403).json({ success: false, error: { message: 'Forbidden', code: 'FORBIDDEN' } });
    }

    const oldPath = file.path;

    if (name) file.name = name;
    if (path) file.path = path;
    if (content !== undefined && file.type === 'file') {
      file.content = content;
      file.size = Buffer.byteLength(content, 'utf8');
    }

    await file.save();

    // If a folder's path is updated, recursively update its children's paths
    if (file.type === 'folder' && path && path !== oldPath) {
      const children = await FileNode.find({
        projectId: file.projectId,
        path: new RegExp('^' + escapeRegExp(oldPath) + '/')
      });

      for (const child of children) {
        const relativePart = child.path.substring(oldPath.length);
        child.path = path + relativePart;
        await child.save();
      }
    }

    return res.status(200).json({
      success: true,
      data: file
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to update file node', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};

export const deleteFileNode = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { fileId } = req.params;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ success: false, error: { message: 'Unauthorized', code: 'UNAUTHORIZED' } });
    }

    const file = await FileNode.findById(fileId);
    if (!file) {
      return res.status(404).json({ success: false, error: { message: 'File not found', code: 'NOT_FOUND' } });
    }

    if (!(await hasProjectAccess(file.projectId.toString(), userId))) {
      return res.status(403).json({ success: false, error: { message: 'Forbidden', code: 'FORBIDDEN' } });
    }

    const pathToDelete = file.path;
    const projectId = file.projectId;

    await file.deleteOne();

    // If folder, recursively delete child nodes
    if (file.type === 'folder') {
      await FileNode.deleteMany({
        projectId,
        path: new RegExp('^' + escapeRegExp(pathToDelete) + '/')
      });
    }

    return res.status(200).json({
      success: true,
      data: { message: 'Node deleted successfully' }
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to delete file node', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};
