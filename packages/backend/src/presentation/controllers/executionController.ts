import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { addExecutionJob } from '../../infrastructure/queue/executionQueue';
import AnalyticsEvent from '../../infrastructure/db/models/AnalyticsEvent';
import mongoose from 'mongoose';

export const runCode = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { languageId, sourceCode, stdin, projectId } = req.body;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: { message: 'Unauthorized', code: 'UNAUTHORIZED' }
      });
    }

    if (!languageId || !sourceCode) {
      return res.status(400).json({
        success: false,
        error: { message: 'Language ID and source code are required', code: 'VALIDATION_ERROR' }
      });
    }

    // Schedule job in BullMQ/sandbox runner
    const result = await addExecutionJob({
      languageId: Number(languageId),
      sourceCode,
      stdin
    });

    // Record Analytics Event asynchronously
    try {
      const event = new AnalyticsEvent({
        projectId: projectId ? new mongoose.Types.ObjectId(projectId) : null,
        userId: new mongoose.Types.ObjectId(userId),
        eventType: 'code_execution',
        metaData: {
          languageId: Number(languageId),
          status: result.status.description,
          hasError: result.stderr.length > 0 || !!result.compileError
        }
      });
      await event.save();
    } catch (analyticsErr: any) {
      console.warn('Failed to log analytics event:', analyticsErr.message);
    }

    return res.status(200).json({
      success: true,
      data: result
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Execution request failed', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};
