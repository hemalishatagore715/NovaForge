import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import AnalyticsEvent from '../../infrastructure/db/models/AnalyticsEvent';
import mongoose from 'mongoose';

export const getProjectAnalytics = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ success: false, error: { message: 'Unauthorized', code: 'UNAUTHORIZED' } });
    }

    // Run aggregation mapping event types to occurrence counts
    const aggregation = await AnalyticsEvent.aggregate([
      {
        $match: {
          projectId: new mongoose.Types.ObjectId(projectId),
          userId: new mongoose.Types.ObjectId(userId)
        }
      },
      {
        $group: {
          _id: '$eventType',
          count: { $sum: 1 }
        }
      }
    ]);

    // Format output as a clean key-value map
    const stats = aggregation.reduce((acc, current) => {
      acc[current._id] = current.count;
      return acc;
    }, {} as Record<string, number>);

    // Guarantee default fields are present
    const defaultStats = {
      project_created: 0,
      ai_request: 0,
      code_execution: 0,
      git_commit: 0,
      deployment: 0,
      activity: 0,
      ...stats
    };

    return res.status(200).json({
      success: true,
      data: defaultStats
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to aggregate project analytics', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};

export const getDashboardAnalytics = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ success: false, error: { message: 'Unauthorized', code: 'UNAUTHORIZED' } });
    }

    // Run group count of all user interactions
    const userEvents = await AnalyticsEvent.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: '$eventType',
          count: { $sum: 1 }
        }
      }
    ]);

    const overallStats = userEvents.reduce((acc, current) => {
      acc[current._id] = current.count;
      return acc;
    }, {} as Record<string, number>);

    // Fetch language distribution metrics (for code runs)
    const languageAggregation = await AnalyticsEvent.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
          eventType: 'code_execution'
        }
      },
      {
        $group: {
          _id: '$metaData.languageId',
          count: { $sum: 1 }
        }
      }
    ]);

    const languageUsage = languageAggregation.map((item) => {
      let langName = 'Other';
      if (item._id === 63 || item._id === 93) langName = 'JavaScript/Node';
      else if (item._id === 71) langName = 'Python';
      else if (item._id === 50) langName = 'C';
      else if (item._id === 54) langName = 'C++';
      else if (item._id === 62) langName = 'Java';

      return {
        language: langName,
        runs: item.count
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        events: {
          project_created: 0,
          ai_request: 0,
          code_execution: 0,
          git_commit: 0,
          deployment: 0,
          activity: 0,
          ...overallStats
        },
        languages: languageUsage
      }
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to aggregate dashboard metrics', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};
