export interface PluginContext {
  projectId: string;
  config: Record<string, any>;
}

export interface DeploymentResult {
  success: boolean;
  url?: string;
  logs: string[];
}

export interface ICloudIDEPlugin {
  name: string;
  version: string;
  description: string;
  
  onInitialize(ctx: PluginContext): Promise<void>;
  onFileSave?(projectId: string, filePath: string, content: string): Promise<void>;
  onDeploy?(projectId: string, userId: string, files: Array<{ path: string; content: string }>): Promise<DeploymentResult>;
}
