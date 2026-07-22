import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import AIEngine from '../../infrastructure/ai/AIEngine';
import AnalyticsEvent from '../../infrastructure/db/models/AnalyticsEvent';
import mongoose from 'mongoose';

const aiEngine = new AIEngine();

export const explainCode = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { projectId, activeFilePath, activeFileContent, diagnostics } = req.body;
    const userId = req.userId;

    if (!userId || !projectId || !activeFilePath || activeFileContent === undefined) {
      return res.status(400).json({
        success: false,
        error: { message: 'Missing required context parameters', code: 'VALIDATION_ERROR' }
      });
    }

    const explanation = await aiEngine.explainCode(
      projectId,
      userId,
      activeFilePath,
      activeFileContent,
      diagnostics
    );

    // Asynchronously log analytics
    try {
      await new AnalyticsEvent({
        projectId: new mongoose.Types.ObjectId(projectId),
        userId: new mongoose.Types.ObjectId(userId),
        eventType: 'ai_request',
        metaData: { action: 'explain', path: activeFilePath }
      }).save();
    } catch (err: any) {
      console.warn('Failed to log AI request analytics:', err.message);
    }

    return res.status(200).json({
      success: true,
      data: { explanation }
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to explain code', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};

export const debugCode = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { projectId, activeFilePath, activeFileContent, errorMsg, diagnostics } = req.body;
    const userId = req.userId;

    if (!userId || !projectId || !activeFilePath || activeFileContent === undefined || !errorMsg) {
      return res.status(400).json({
        success: false,
        error: { message: 'Missing required parameters for debugging', code: 'VALIDATION_ERROR' }
      });
    }

    const fix = await aiEngine.debugCode(
      projectId,
      userId,
      activeFilePath,
      activeFileContent,
      errorMsg,
      diagnostics
    );

    try {
      await new AnalyticsEvent({
        projectId: new mongoose.Types.ObjectId(projectId),
        userId: new mongoose.Types.ObjectId(userId),
        eventType: 'ai_request',
        metaData: { action: 'debug', path: activeFilePath }
      }).save();
    } catch (err: any) {
      console.warn('Failed to log AI request analytics:', err.message);
    }

    return res.status(200).json({
      success: true,
      data: { fix }
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to debug code', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};

export const generateCode = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { projectId, activeFilePath, activeFileContent, prompt, diagnostics } = req.body;
    const userId = req.userId;

    if (!userId || !projectId || !activeFilePath || activeFileContent === undefined || !prompt) {
      return res.status(400).json({
        success: false,
        error: { message: 'Missing required parameters for code generation', code: 'VALIDATION_ERROR' }
      });
    }

    const generatedCode = await aiEngine.generateCode(
      projectId,
      userId,
      activeFilePath,
      activeFileContent,
      prompt,
      diagnostics
    );

    try {
      await new AnalyticsEvent({
        projectId: new mongoose.Types.ObjectId(projectId),
        userId: new mongoose.Types.ObjectId(userId),
        eventType: 'ai_request',
        metaData: { action: 'generate', path: activeFilePath, promptLength: prompt.length }
      }).save();
    } catch (err: any) {
      console.warn('Failed to log AI request analytics:', err.message);
    }

    return res.status(200).json({
      success: true,
      data: { code: generatedCode }
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to generate code', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};

export const generateSystemDesign = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { projectId, requirements } = req.body;
    const userId = req.userId;

    if (!userId || !projectId || !requirements) {
      return res.status(400).json({
        success: false,
        error: { message: 'Missing requirements input', code: 'VALIDATION_ERROR' }
      });
    }

    const design = await aiEngine.generateSystemDesign(projectId, userId, requirements);

    try {
      await new AnalyticsEvent({
        projectId: new mongoose.Types.ObjectId(projectId),
        userId: new mongoose.Types.ObjectId(userId),
        eventType: 'ai_request',
        metaData: { action: 'system_design' }
      }).save();
    } catch (err: any) {
      console.warn('Failed to log AI request analytics:', err.message);
    }

    return res.status(200).json({
      success: true,
      data: { design }
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to generate system design', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};

export const generateAlgorithm = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { projectId, topic } = req.body;
    const userId = req.userId;

    if (!userId || !projectId || !topic) {
      return res.status(400).json({
        success: false,
        error: { message: 'Missing algorithm topic parameter', code: 'VALIDATION_ERROR' }
      });
    }

    const result = await aiEngine.generateAlgorithm(projectId, userId, topic);

    try {
      await new AnalyticsEvent({
        projectId: new mongoose.Types.ObjectId(projectId),
        userId: new mongoose.Types.ObjectId(userId),
        eventType: 'ai_request',
        metaData: { action: 'algorithm', topic }
      }).save();
    } catch (err: any) {
      console.warn('Failed to log AI request analytics:', err.message);
    }

    return res.status(200).json({
      success: true,
      data: { result }
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to generate algorithm', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};
