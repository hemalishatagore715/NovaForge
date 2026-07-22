import mongoose, { Schema, Document } from 'mongoose';

export interface IProjectSettings {
  theme: string;
  tabSize: number;
  fontSize: number;
}

export interface IProject extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  githubRepoUrl?: string;
  settings: IProjectSettings;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    githubRepoUrl: { type: String, default: null },
    settings: {
      theme: { type: String, default: 'vs-dark' },
      tabSize: { type: Number, default: 2 },
      fontSize: { type: Number, default: 14 }
    }
  },
  {
    timestamps: true
  }
);

export const Project = mongoose.model<IProject>('Project', ProjectSchema);
export default Project;
