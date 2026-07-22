import mongoose, { Schema, Document } from 'mongoose';

export interface IFileNode extends Document {
  projectId: mongoose.Types.ObjectId;
  name: string;
  path: string; // e.g. "/src/App.tsx"
  type: 'file' | 'folder';
  content?: string; // Optional for folders
  parentId?: mongoose.Types.ObjectId; // Optional link to parent folder
  size?: number;
  createdAt: Date;
  updatedAt: Date;
}

const FileNodeSchema = new Schema<IFileNode>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    name: { type: String, required: true },
    path: { type: String, required: true },
    type: { type: String, enum: ['file', 'folder'], required: true },
    content: { type: String, default: '' },
    parentId: { type: Schema.Types.ObjectId, ref: 'FileNode', default: null },
    size: { type: Number, default: 0 }
  },
  {
    timestamps: true
  }
);

// Compound index to guarantee uniqueness of file paths in a single project
FileNodeSchema.index({ projectId: 1, path: 1 }, { unique: true });

export const FileNode = mongoose.model<IFileNode>('FileNode', FileNodeSchema);
export default FileNode;
