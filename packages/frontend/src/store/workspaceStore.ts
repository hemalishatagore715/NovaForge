import { create } from 'zustand';
import axios from 'axios';

// API Setup
const api = axios.create({
  baseURL: 'http://localhost:5000/api/v1',
  withCredentials: true
});

// Configure auth header helper
export const setAuthToken = (token: string | null) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
};

export interface FileNode {
  _id: string;
  projectId: string;
  name: string;
  path: string;
  type: 'file' | 'folder';
  parentId?: string;
  size?: number;
  content?: string;
}

export interface Project {
  _id: string;
  name: string;
  description: string;
  settings: {
    theme: string;
    tabSize: number;
    fontSize: number;
  };
}

interface WorkspaceState {
  projects: Project[];
  currentProject: Project | null;
  files: FileNode[];
  openTabs: string[]; // Paths of open files
  activeTab: string | null; // Path of currently visible file
  fileContents: Record<string, string>; // path -> content cache
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchProjects: () => Promise<void>;
  createProject: (name: string, description?: string) => Promise<Project | null>;
  selectProject: (project: Project) => Promise<void>;
  fetchProjectFiles: (projectId: string) => Promise<void>;
  openFile: (file: FileNode) => Promise<void>;
  closeFile: (path: string) => void;
  updateFileLocalContent: (path: string, content: string) => void;
  saveFile: (path: string) => Promise<void>;
  createFileNode: (name: string, path: string, type: 'file' | 'folder', parentId?: string) => Promise<void>;
  deleteFileNode: (fileId: string) => Promise<void>;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  projects: [],
  currentProject: null,
  files: [],
  openTabs: [],
  activeTab: null,
  fileContents: {},
  isLoading: false,
  error: null,

  fetchProjects: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/projects');
      set({ projects: response.data.data, isLoading: false });
    } catch (err: any) {
      set({ error: err.response?.data?.error?.message || 'Failed to fetch projects', isLoading: false });
    }
  },

  createProject: async (name, description) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post('/projects', { name, description });
      const newProject = response.data.data;
      set((state) => ({
        projects: [newProject, ...state.projects],
        isLoading: false
      }));
      return newProject;
    } catch (err: any) {
      set({ error: err.response?.data?.error?.message || 'Failed to create project', isLoading: false });
      return null;
    }
  },

  selectProject: async (project) => {
    set({ currentProject: project, openTabs: [], activeTab: null, fileContents: {} });
    await get().fetchProjectFiles(project._id);
  },

  fetchProjectFiles: async (projectId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/files/project/${projectId}`);
      set({ files: response.data.data, isLoading: false });
    } catch (err: any) {
      set({ error: err.response?.data?.error?.message || 'Failed to fetch files', isLoading: false });
    }
  },

  openFile: async (file) => {
    const { openTabs, fileContents } = get();
    
    // Add tab if not already present
    if (!openTabs.includes(file.path)) {
      set({ openTabs: [...openTabs, file.path] });
    }
    
    set({ activeTab: file.path });

    // Fetch contents if not already loaded
    if (fileContents[file.path] === undefined) {
      try {
        const response = await api.get(`/files/${file._id}`);
        const content = response.data.data.content || '';
        set((state) => ({
          fileContents: {
            ...state.fileContents,
            [file.path]: content
          }
        }));
      } catch (err: any) {
        set({ error: 'Failed to fetch file content' });
      }
    }
  },

  closeFile: (path) => {
    const { openTabs, activeTab } = get();
    const filteredTabs = openTabs.filter((t) => t !== path);
    
    let nextActive = activeTab;
    if (activeTab === path) {
      nextActive = filteredTabs.length > 0 ? filteredTabs[filteredTabs.length - 1] : null;
    }

    set({ openTabs: filteredTabs, activeTab: nextActive });
  },

  updateFileLocalContent: (path, content) => {
    set((state) => ({
      fileContents: {
        ...state.fileContents,
        [path]: content
      }
    }));
  },

  saveFile: async (path) => {
    const { files, fileContents } = get();
    const node = files.find((f) => f.path === path);
    if (!node) return;

    const content = fileContents[path] || '';
    try {
      await api.put(`/files/${node._id}`, { content });
    } catch (err: any) {
      set({ error: 'Failed to save file contents' });
    }
  },

  createFileNode: async (name, path, type, parentId) => {
    const { currentProject } = get();
    if (!currentProject) return;

    try {
      const response = await api.post('/files', {
        projectId: currentProject._id,
        name,
        path,
        type,
        parentId
      });

      set((state) => ({
        files: [...state.files, response.data.data].sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name))
      }));
    } catch (err: any) {
      set({ error: err.response?.data?.error?.message || 'Failed to create file' });
    }
  },

  deleteFileNode: async (fileId) => {
    const { files, activeTab, openTabs } = get();
    const nodeToDelete = files.find((f) => f._id === fileId);
    if (!nodeToDelete) return;

    try {
      await api.delete(`/files/${fileId}`);

      // Filter out deleted nodes from tree state
      const isChild = (path: string, parentPath: string) => path.startsWith(parentPath + '/');
      const updatedFiles = files.filter(
        (f) => f._id !== fileId && (nodeToDelete.type !== 'folder' || !isChild(f.path, nodeToDelete.path))
      );

      // Close affected tabs
      const remainingTabs = openTabs.filter(
        (tabPath) => tabPath !== nodeToDelete.path && (nodeToDelete.type !== 'folder' || !isChild(tabPath, nodeToDelete.path))
      );

      let nextActive = activeTab;
      if (activeTab && !remainingTabs.includes(activeTab)) {
        nextActive = remainingTabs.length > 0 ? remainingTabs[remainingTabs.length - 1] : null;
      }

      set({
        files: updatedFiles,
        openTabs: remainingTabs,
        activeTab: nextActive
      });
    } catch (err: any) {
      set({ error: err.response?.data?.error?.message || 'Failed to delete file' });
    }
  }
}));
