import React, { useState } from 'react';
import { useWorkspaceStore, type FileNode } from '../../../store/workspaceStore';
import { Folder, FolderOpen, FileCode, Plus, Trash2 } from 'lucide-react';

interface FileNodeItemProps {
  node: FileNode;
  level: number;
  expandedFolders: Record<string, boolean>;
  toggleFolder: (path: string) => void;
  onCreateChild: (parentPath: string, type: 'file' | 'folder') => void;
  onDeleteNode: (id: string, name: string) => void;
}

const FileNodeItem: React.FC<FileNodeItemProps> = ({
  node,
  level,
  expandedFolders,
  toggleFolder,
  onCreateChild,
  onDeleteNode
}) => {
  const { openFile, activeTab } = useWorkspaceStore();
  const isFolder = node.type === 'folder';
  const isExpanded = expandedFolders[node.path] || false;
  const paddingLeft = `${level * 12 + 8}px`;

  const handleClick = () => {
    if (isFolder) {
      toggleFolder(node.path);
    } else {
      openFile(node);
    }
  };

  const isActive = activeTab === node.path;

  return (
    <div
      style={{ paddingLeft }}
      className={`group flex items-center justify-between py-1.5 pr-2 cursor-pointer text-xs rounded transition-all duration-150 ${
        isActive 
          ? 'bg-zinc-800/80 text-zinc-100 border-l-2 border-zinc-200' 
          : 'text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-200'
      }`}
      onClick={handleClick}
    >
      <div className="flex items-center gap-2 overflow-hidden truncate">
        {isFolder ? (
          isExpanded ? (
            <FolderOpen className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
          ) : (
            <Folder className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          )
        ) : (
          <FileCode className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
        )}
        <span className="truncate">{node.name}</span>
      </div>

      {/* Hover action triggers */}
      <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
        {isFolder && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onCreateChild(node.path, 'file');
            }}
            title="Create File"
            className="p-0.5 rounded hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDeleteNode(node._id, node.name);
          }}
          title="Delete"
          className="p-0.5 rounded hover:bg-zinc-700/80 text-zinc-400 hover:text-rose-400"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const FileTree: React.FC = () => {
  const { files, createFileNode, deleteFileNode, currentProject } = useWorkspaceStore();
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});

  const toggleFolder = (path: string) => {
    setExpandedFolders((prev) => ({
      ...prev,
      [path]: !prev[path]
    }));
  };

  const handleCreateChild = (parentPath: string, type: 'file' | 'folder') => {
    const name = window.prompt(`Enter ${type} name:`);
    if (!name) return;
    const finalPath = parentPath === '/' ? `/${name}` : `${parentPath}/${name}`;
    createFileNode(name, finalPath, type);
  };

  const handleDeleteNode = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to delete ${name}?`)) {
      deleteFileNode(id);
    }
  };

  const handleCreateRootNode = (type: 'file' | 'folder') => {
    const name = window.prompt(`Enter root ${type} name:`);
    if (!name) return;
    createFileNode(name, `/${name}`, type);
  };

  if (!currentProject) {
    return (
      <div className="p-4 text-center text-xs text-zinc-500">
        No active project context. Select or create one first.
      </div>
    );
  }

  // Filter and sort tree structure
  const renderTree = (parentPath: string = '/', level: number = 0) => {
    const children = files.filter((f) => {
      if (parentPath === '/') {
        // Root files/folders have paths like "/index.js" or "/src", meaning one slash only
        return f.path.startsWith('/') && f.path.split('/').length === 2;
      } else {
        const relativePart = f.path.substring(parentPath.length);
        return f.path.startsWith(parentPath + '/') && relativePart.split('/').length === 2;
      }
    });

    return children.map((node) => {
      const isExpanded = expandedFolders[node.path] || false;
      return (
        <React.Fragment key={node._id}>
          <FileNodeItem
            node={node}
            level={level}
            expandedFolders={expandedFolders}
            toggleFolder={toggleFolder}
            onCreateChild={handleCreateChild}
            onDeleteNode={handleDeleteNode}
          />
          {node.type === 'folder' && isExpanded && renderTree(node.path, level + 1)}
        </React.Fragment>
      );
    });
  };

  return (
    <div className="flex flex-col h-full bg-[#0f0f11] text-zinc-300">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800 text-[10px] font-bold text-zinc-500 uppercase tracking-widest bg-[#09090b]">
        <span>Workspace Explorer</span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleCreateRootNode('file')}
            title="New Root File"
            className="p-1 rounded hover:bg-zinc-800 hover:text-zinc-200 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleCreateRootNode('folder')}
            title="New Root Folder"
            className="p-1 rounded hover:bg-zinc-800 hover:text-zinc-200 transition-colors"
          >
            <Folder className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Recursive Directory Nodes wrapper */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5 scrollbar-thin scrollbar-thumb-zinc-800">
        {files.length === 0 ? (
          <div className="text-center text-zinc-600 text-xs py-6">
            Workspace is empty. Create a file to start.
          </div>
        ) : (
          renderTree('/', 0)
        )}
      </div>
    </div>
  );
};

export default FileTree;
