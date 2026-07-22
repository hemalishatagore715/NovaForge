import mongoose, { Schema, Document } from 'mongoose';

export interface IAIMemory extends Document {
  projectId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  type: 'preference' | 'conversation' | 'resolved_bug';
  key: string;
  value: Schema.Types.Mixed;
  timestamp: Date;
}

const AIMemorySchema = new Schema<IAIMemory>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['preference', 'conversation', 'resolved_bug'], required: true },
    key: { type: String, required: true },
    value: { type: Schema.Types.Mixed, required: true },
    timestamp: { type: Date, default: Date.now }
  },
  {
    timestamps: true
  }
);

export const AIMemory = mongoose.model<IAIMemory>('AIMemory', AIMemorySchema);
export default AIMemory;
