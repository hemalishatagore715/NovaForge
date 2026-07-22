import { ICloudIDEPlugin, PluginContext, DeploymentResult } from '../../core/plugins/Plugin';
import PluginConfig from '../db/models/PluginConfig';
import FileNode from '../db/models/FileNode';

import VercelPlugin from './VercelPlugin';
import DockerPlugin from './DockerPlugin';

export class PluginRegistry {
  private plugins: Map<string, ICloudIDEPlugin> = new Map();

  constructor() {
    // Automatically register baseline plugins
    this.registerPlugin(new VercelPlugin());
    this.registerPlugin(new DockerPlugin());
  }

  public registerPlugin(plugin: ICloudIDEPlugin) {
    this.plugins.set(plugin.name, plugin);
    console.log(`Plugin registered: ${plugin.name} v${plugin.version}`);
  }

  /**
   * Safe helper to load a project's plugin configuration, confirming if it's active.
   */
  private async getPluginContext(projectId: string, pluginName: string): Promise<PluginContext | null> {
    const configDoc = await PluginConfig.findOne({ projectId, pluginName });
    if (!configDoc || !configDoc.isEnabled) {
      return null;
    }
    return {
      projectId,
      config: configDoc.config || {}
    };
  }

  /**
   * Fires the onInitialize hook for all active plugins in a project
   */
  public async initializeProjectPlugins(projectId: string): Promise<void> {
    for (const [name, plugin] of this.plugins.entries()) {
      const ctx = await this.getPluginContext(projectId, name);
      if (ctx) {
        try {
          await plugin.onInitialize(ctx);
        } catch (err: any) {
          console.error(`Plugin '${name}' failed onInitialize:`, err.message);
        }
      }
    }
  }

  /**
   * Fires file save hooks across active plugins
   */
  public async triggerFileSave(projectId: string, filePath: string, content: string): Promise<void> {
    for (const [name, plugin] of this.plugins.entries()) {
      if (plugin.onFileSave) {
        const ctx = await this.getPluginContext(projectId, name);
        if (ctx) {
          try {
            await plugin.onFileSave(projectId, filePath, content);
          } catch (err: any) {
            console.error(`Plugin '${name}' failed onFileSave:`, err.message);
          }
        }
      }
    }
  }

  /**
   * Executes deployment pipeline using the active deployment plugin
   */
  public async triggerDeployment(projectId: string, userId: string, targetPluginName: string): Promise<DeploymentResult> {
    const plugin = this.plugins.get(targetPluginName);
    if (!plugin || !plugin.onDeploy) {
      return {
        success: false,
        logs: [`Deployment plugin '${targetPluginName}' is not loaded or does not support deployment hooks.`]
      };
    }

    const ctx = await this.getPluginContext(projectId, targetPluginName);
    if (!ctx) {
      return {
        success: false,
        logs: [`Plugin '${targetPluginName}' is disabled or not configured in this project.`]
      };
    }

    try {
      // Gather files for deployment
      const files = await FileNode.find({ projectId, type: 'file' });
      const filePayload = files.map(f => ({
        path: f.path,
        content: f.content || ''
      }));

      return await plugin.onDeploy(projectId, userId, filePayload);
    } catch (error: any) {
      return {
        success: false,
        logs: [`Deployment execution crashed: ${error.message}`]
      };
    }
  }
}

export const globalPluginRegistry = new PluginRegistry();
export default globalPluginRegistry;
