import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth';
import Project from '../../infrastructure/db/models/Project';
import FileNode from '../../infrastructure/db/models/FileNode';

export const createProject = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, description, template } = req.body;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: { message: 'Unauthorized. User context missing.', code: 'UNAUTHORIZED' }
      });
    }

    if (!name) {
      return res.status(400).json({
        success: false,
        error: { message: 'Project name is required', code: 'VALIDATION_ERROR' }
      });
    }

    // Create the project document
    const project = new Project({
      userId: new mongoose.Types.ObjectId(userId),
      name,
      description: description || '',
      settings: {
        theme: 'vs-dark',
        tabSize: 2,
        fontSize: 14
      }
    });

    await project.save();

    // Create a default file structure based on selected template (default to Javascript)
    const projectId = project._id;
    const defaultFiles = [
      {
        name: 'README.md',
        path: '/README.md',
        type: 'file' as const,
        content: `# ${name}\n\nThis is your dynamic AI cloud workspace.\nRun and debug code online.`
      },
      {
        name: 'index.js',
        path: '/index.js',
        type: 'file' as const,
        content: `// Dynamic Playground\nconsole.log("Hello from Nova Cloud IDE!");\n\nfunction sum(a, b) {\n  return a + b;\n}\n\nconsole.log("Sum result:", sum(10, 5));\n`
      }
    ];

    for (const file of defaultFiles) {
      const node = new FileNode({
        projectId,
        name: file.name,
        path: file.path,
        type: file.type,
        content: file.content
      });
      await node.save();
    }

    return res.status(201).json({
      success: true,
      data: project
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to create project', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};

export const getProjects = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: { message: 'Unauthorized', code: 'UNAUTHORIZED' }
      });
    }

    const projects = await Project.find({ userId: new mongoose.Types.ObjectId(userId) }).sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      data: projects
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to retrieve projects', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};

export const getProject = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: { message: 'Unauthorized', code: 'UNAUTHORIZED' }
      });
    }

    const project = await Project.findOne({
      _id: new mongoose.Types.ObjectId(projectId),
      userId: new mongoose.Types.ObjectId(userId)
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        error: { message: 'Project not found', code: 'NOT_FOUND' }
      });
    }

    return res.status(200).json({
      success: true,
      data: project
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to retrieve project', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};

export const deleteProject = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: { message: 'Unauthorized', code: 'UNAUTHORIZED' }
      });
    }

    const project = await Project.findOneAndDelete({
      _id: new mongoose.Types.ObjectId(projectId),
      userId: new mongoose.Types.ObjectId(userId)
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        error: { message: 'Project not found', code: 'NOT_FOUND' }
      });
    }

    // Cascade delete associated file system nodes
    await FileNode.deleteMany({ projectId: project._id });

    return res.status(200).json({
      success: true,
      data: { message: 'Project and all files deleted successfully' }
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to delete project', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};
