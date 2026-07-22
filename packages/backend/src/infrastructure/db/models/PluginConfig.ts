import mongoose, { Schema, Document } from 'mongoose';

export interface IPluginConfig extends Document {
  projectId: mongoose.Types.ObjectId;
  pluginName: string;
  isEnabled: boolean;
  config: Record<string, any>; // Stores key-value parameters (apiKeys, domain urls)
  updatedAt: Date;
}

const PluginConfigSchema = new Schema<IPluginConfig>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    pluginName: { type: String, required: true },
    isEnabled: { type: Boolean, default: true },
    config: { type: Schema.Types.Mixed, default: {} }
  },
  {
    timestamps: true
  }
);

// Compound index to guarantee uniqueness of plugin configurations per project
PluginConfigSchema.index({ projectId: 1, pluginName: 1 }, { unique: true });

export const PluginConfig = mongoose.model<IPluginConfig>('PluginConfig', PluginConfigSchema);
export default PluginConfig;
