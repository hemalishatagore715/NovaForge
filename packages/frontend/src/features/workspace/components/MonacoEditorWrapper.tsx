import React, { useEffect, useRef } from 'react';
import Editor, { type Monaco } from '@monaco-editor/react';
import { useWorkspaceStore } from '../../../store/workspaceStore';

const getLanguageFromPath = (path: string): string => {
  const ext = path.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'js':
    case 'jsx':
      return 'javascript';
    case 'ts':
    case 'tsx':
      return 'typescript';
    case 'html':
      return 'html';
    case 'css':
      return 'css';
    case 'json':
      return 'json';
    case 'py':
      return 'python';
    case 'cpp':
    case 'cc':
    case 'h':
      return 'cpp';
    case 'c':
      return 'c';
    case 'java':
      return 'java';
    case 'md':
      return 'markdown';
    default:
      return 'plaintext';
  }
};

export const MonacoEditorWrapper: React.FC = () => {
  const { activeTab, fileContents, updateFileLocalContent, saveFile } = useWorkspaceStore();
  const editorRef = useRef<any>(null);

  const activeContent = activeTab ? fileContents[activeTab] || '' : '';
  const language = activeTab ? getLanguageFromPath(activeTab) : 'plaintext';

  const handleEditorChange = (value: string | undefined) => {
    if (activeTab && value !== undefined) {
      updateFileLocalContent(activeTab, value);
    }
  };

  const handleEditorDidMount = (editor: any, monaco: Monaco) => {
    editorRef.current = editor;

    // Custom dark theme injection
    monaco.editor.defineTheme('custom-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '7c7c8c', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'ff79c6', fontStyle: 'bold' },
        { token: 'string', foreground: 'f1fa8c' },
        { token: 'number', foreground: 'bd93f9' }
      ],
      colors: {
        'editor.background': '#09090b', // match tailwind neutral-950
        'editor.foreground': '#f8f8f2',
        'editor.lineHighlightBackground': '#18181b',
        'editorCursor.foreground': '#aeafad',
        'editorWhitespace.foreground': '#3b3a32',
        'editorLineNumber.foreground': '#52525b',
        'editorLineNumber.activeForeground': '#a1a1aa'
      }
    });

    monaco.editor.setTheme('custom-dark');

    // Ctrl+S keybinding mapping
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      if (activeTab) {
        saveFile(activeTab);
      }
    });
  };

  useEffect(() => {
    // Focus editor when tab changes
    if (editorRef.current) {
      editorRef.current.focus();
    }
  }, [activeTab]);

  if (!activeTab) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-zinc-500 bg-[#09090b]">
        <div className="p-6 border border-dashed border-zinc-800 rounded-lg flex flex-col items-center max-w-sm text-center">
          <svg
            className="w-12 h-12 mb-4 text-zinc-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <h3 className="text-zinc-300 font-medium mb-1">No Active File</h3>
          <p className="text-xs text-zinc-500">
            Select a file from the explorer sidebar or create a new one to begin coding.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-[#09090b]">
      <Editor
        height="100%"
        width="100%"
        language={language}
        value={activeContent}
        onChange={handleEditorChange}
        onMount={handleEditorDidMount}
        loading={
          <div className="flex items-center justify-center h-full bg-[#09090b] text-zinc-400 text-sm">
            Spinning up editor environment...
          </div>
        }
        options={{
          minimap: { enabled: true },
          fontSize: 14,
          fontFamily: "'Fira Code', 'Courier New', monospace",
          fontLigatures: true,
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          smoothScrolling: true,
          padding: { top: 12 },
          automaticLayout: true,
          scrollbar: {
            vertical: 'visible',
            horizontal: 'visible',
            verticalScrollbarSize: 8,
            horizontalScrollbarSize: 8
          }
        }}
      />
    </div>
  );
};

export default MonacoEditorWrapper;
