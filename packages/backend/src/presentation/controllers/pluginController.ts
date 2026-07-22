import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import globalPluginRegistry from '../../infrastructure/plugins/PluginRegistry';
import PluginConfig from '../../infrastructure/db/models/PluginConfig';
import AnalyticsEvent from '../../infrastructure/db/models/AnalyticsEvent';
import mongoose from 'mongoose';

export const deployProject = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const { pluginName } = req.body;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ success: false, error: { message: 'Unauthorized', code: 'UNAUTHORIZED' } });
    }

    if (!pluginName) {
      return res.status(400).json({ success: false, error: { message: 'Plugin name is required for deployment target', code: 'VALIDATION_ERROR' } });
    }

    // Call the plugin registry to trigger the deployment
    const result = await globalPluginRegistry.triggerDeployment(projectId, userId, pluginName);

    // Record deployment outcome inside Analytics
    try {
      const event = new AnalyticsEvent({
        projectId: new mongoose.Types.ObjectId(projectId),
        userId: new mongoose.Types.ObjectId(userId),
        eventType: 'deployment',
        metaData: {
          plugin: pluginName,
          success: result.success,
          url: result.url || null
        }
      });
      await event.save();
    } catch (analyticsErr: any) {
      console.warn('Failed to log deployment analytics:', analyticsErr.message);
    }

    return res.status(200).json({
      success: true,
      data: result
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Deployment execution failed', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};

export const configurePlugin = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const { pluginName, isEnabled, config } = req.body;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ success: false, error: { message: 'Unauthorized', code: 'UNAUTHORIZED' } });
    }

    const pluginConfig = await PluginConfig.findOneAndUpdate(
      {
        projectId: new mongoose.Types.ObjectId(projectId),
        pluginName
      },
      {
        isEnabled: isEnabled !== undefined ? isEnabled : true,
        config: config || {}
      },
      { upsert: true, new: true }
    );

    return res.status(200).json({
      success: true,
      data: pluginConfig
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Failed to configure plugin', code: 'INTERNAL_SERVER_ERROR' }
    });
  }
};
