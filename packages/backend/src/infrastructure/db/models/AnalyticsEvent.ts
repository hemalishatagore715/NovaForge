import mongoose, { Schema, Document } from 'mongoose';

export interface IAnalyticsEvent extends Document {
  projectId?: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  eventType: 'project_created' | 'ai_request' | 'code_execution' | 'git_commit' | 'deployment' | 'activity';
  metaData: Record<string, any>;
  timestamp: Date;
}

const AnalyticsEventSchema = new Schema<IAnalyticsEvent>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    eventType: { 
      type: String, 
      enum: ['project_created', 'ai_request', 'code_execution', 'git_commit', 'deployment', 'activity'], 
      required: true 
    },
    metaData: { type: Schema.Types.Mixed, default: {} },
    timestamp: { type: Date, default: Date.now }
  }
);

export const AnalyticsEvent = mongoose.model<IAnalyticsEvent>('AnalyticsEvent', AnalyticsEventSchema);
export default AnalyticsEvent;
