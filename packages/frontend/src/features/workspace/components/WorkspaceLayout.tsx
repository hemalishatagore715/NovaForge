import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useWorkspaceStore } from '../../../store/workspaceStore';
import MonacoEditorWrapper from './MonacoEditorWrapper';
import FileTree from './FileTree';
import TerminalPanel from './TerminalPanel';
import AIAssistant from './AIAssistant';
import { Play, CloudLightning, LineChart, Cpu, X, Settings, FolderTree } from 'lucide-react';

export const WorkspaceLayout: React.FC = () => {
  const {
    currentProject,
    openTabs,
    activeTab,
    closeFile,
    fileContents
  } = useWorkspaceStore();

  const [leftSidebarTab, setLeftSidebarTab] = useState<'explorer' | 'analytics' | 'settings'>('explorer');
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [isExecuting, setIsExecuting] = useState(false);
  const [analyticsData, setAnalyticsData] = useState<Record<string, number>>({
    ai_request: 0,
    code_execution: 0,
    deployment: 0,
    project_created: 0
  });

  const activeContent = activeTab ? fileContents[activeTab] || '' : '';

  // Get project analytics metrics
  const fetchAnalytics = async () => {
    if (!currentProject) return;
    try {
      const response = await axios.get(`http://localhost:5000/api/v1/analytics/project/${currentProject._id}`, {
        withCredentials: true,
        headers: {
          Authorization: axios.defaults.headers.common['Authorization'] || ''
        }
      });
      setAnalyticsData(response.data.data);
    } catch (err) {
      console.warn('Failed to load telemetry stats');
    }
  };

  useEffect(() => {
    if (leftSidebarTab === 'analytics') {
      fetchAnalytics();
    }
  }, [leftSidebarTab, currentProject]);

  // Handle Sandboxed Code run triggers
  const handleExecuteCode = async () => {
    if (!currentProject || !activeTab) return;
    setIsExecuting(true);
    setTerminalLogs((prev) => [...prev, `[Sandbox] Initiating run for ${activeTab}...`]);

    const ext = activeTab.split('.').pop()?.toLowerCase();
    let languageId = 63; // javascript standard Node
    if (ext === 'py') languageId = 71;
    else if (ext === 'cpp' || ext === 'cc') languageId = 54;
    else if (ext === 'c') languageId = 50;
    else if (ext === 'java') languageId = 62;

    try {
      const response = await axios.post(
        'http://localhost:5000/api/v1/execute',
        {
          languageId,
          sourceCode: activeContent,
          projectId: currentProject._id
        },
        {
          withCredentials: true,
          headers: {
            Authorization: axios.defaults.headers.common['Authorization'] || ''
          }
        }
      );

      const result = response.data.data;
      
      const newLogs: string[] = [];
      if (result.compileError) {
        newLogs.push(`\x1b[1;31mCompile Error:\x1b[0m\n${result.compileError}`);
      }
      if (result.stderr) {
        newLogs.push(`\x1b[1;31mRuntime Error:\x1b[0m\n${result.stderr}`);
      }
      if (result.stdout) {
        newLogs.push(result.stdout);
      }
      if (!result.stdout && !result.stderr && !result.compileError) {
        newLogs.push('[Sandbox] Code executed successfully. Empty output.');
      }

      setTerminalLogs((prev) => [...prev, ...newLogs]);
    } catch (err: any) {
      setTerminalLogs((prev) => [...prev, `\x1b[1;31mExecution Failed:\x1b[0m ${err.response?.data?.error?.message || err.message}`]);
    } finally {
      setIsExecuting(false);
    }
  };

  // Handle Project deployments triggers (Vercel Plugin fallback)
  const handleDeployProject = async () => {
    if (!currentProject) return;
    setTerminalLogs((prev) => [...prev, '[Deploy] Triggering deployment runner...']);
    
    try {
      const response = await axios.post(
        `http://localhost:5000/api/v1/plugins/project/${currentProject._id}/deploy`,
        { pluginName: 'vercel' },
        {
          withCredentials: true,
          headers: {
            Authorization: axios.defaults.headers.common['Authorization'] || ''
          }
        }
      );

      const result = response.data.data;
      if (result.logs) {
        setTerminalLogs((prev) => [...prev, ...result.logs]);
      }
    } catch (err: any) {
      setTerminalLogs((prev) => [...prev, `[Deploy] Deployment crashed: ${err.response?.data?.error?.message || err.message}`]);
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#09090b]">
      {/* Top Header Bar */}
      <header className="h-12 border-b border-zinc-800 bg-[#0f0f11] flex items-center justify-between px-4 z-10">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-indigo-400" />
          <span className="font-bold text-sm tracking-wider bg-gradient-to-r from-indigo-200 to-zinc-400 bg-clip-text text-transparent">
            NOVA CLOUD IDE
          </span>
          {currentProject && (
            <span className="px-2 py-0.5 text-[10px] bg-zinc-800 text-zinc-300 rounded font-medium ml-2">
              Workspace: {currentProject.name}
            </span>
          )}
        </div>

        {/* Dynamic header controllers */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExecuteCode}
            disabled={!activeTab || isExecuting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-all duration-200 disabled:opacity-40"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {isExecuting ? 'Running...' : 'Run Code'}
          </button>
          
          <button
            onClick={handleDeployProject}
            disabled={!currentProject}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 transition-all duration-200"
          >
            <CloudLightning className="w-3.5 h-3.5" />
            Deploy Site
          </button>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <div className="flex-1 w-full flex min-h-0">
        {/* Navigation Sidebar switches */}
        <div className="w-12 bg-[#09090b] border-r border-zinc-800 flex flex-col items-center py-4 gap-4">
          <button
            onClick={() => setLeftSidebarTab('explorer')}
            className={`p-2 rounded-lg transition-colors ${leftSidebarTab === 'explorer' ? 'text-zinc-100 bg-zinc-850' : 'text-zinc-500 hover:text-zinc-300'}`}
            title="File Explorer"
          >
            <FolderTree className="w-5 h-5" />
          </button>
          <button
            onClick={() => setLeftSidebarTab('analytics')}
            className={`p-2 rounded-lg transition-colors ${leftSidebarTab === 'analytics' ? 'text-zinc-100 bg-zinc-850' : 'text-zinc-500 hover:text-zinc-300'}`}
            title="Analytics & Telemetry"
          >
            <LineChart className="w-5 h-5" />
          </button>
          <button
            onClick={() => setLeftSidebarTab('settings')}
            className={`p-2 rounded-lg transition-colors ${leftSidebarTab === 'settings' ? 'text-zinc-100 bg-zinc-850' : 'text-zinc-500 hover:text-zinc-300'}`}
            title="IDE Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>

        {/* Left Drawer Panel */}
        <div className="w-64 bg-[#0f0f11] border-r border-zinc-800 flex flex-col min-w-[200px]">
          {leftSidebarTab === 'explorer' && <FileTree />}
          {leftSidebarTab === 'analytics' && (
            <div className="flex flex-col h-full bg-[#0f0f11] p-4 text-zinc-300">
              <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest border-b border-zinc-800 pb-2 mb-4">
                Telemetry Dashboard
              </div>
              <div className="space-y-4">
                <div className="p-3 bg-[#09090b] border border-zinc-850 rounded-lg">
                  <div className="text-zinc-500 text-[10px] uppercase font-bold">AI Tokens Requested</div>
                  <div className="text-xl font-bold mt-1 text-indigo-400">{analyticsData.ai_request} calls</div>
                </div>
                <div className="p-3 bg-[#09090b] border border-zinc-850 rounded-lg">
                  <div className="text-zinc-500 text-[10px] uppercase font-bold">Code Executions</div>
                  <div className="text-xl font-bold mt-1 text-emerald-400">{analyticsData.code_execution} runs</div>
                </div>
                <div className="p-3 bg-[#09090b] border border-zinc-850 rounded-lg">
                  <div className="text-zinc-500 text-[10px] uppercase font-bold">Successful Deploys</div>
                  <div className="text-xl font-bold mt-1 text-zinc-100">{analyticsData.deployment} targets</div>
                </div>
              </div>
            </div>
          )}
          {leftSidebarTab === 'settings' && (
            <div className="p-4 text-zinc-400 text-xs">
              <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest border-b border-zinc-800 pb-2 mb-4">
                IDE CONFIGURATIONS
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block mb-1 text-[10px] text-zinc-500 font-bold uppercase">Editor Font Size</label>
                  <select className="w-full bg-[#09090b] border border-zinc-800 rounded p-1.5 text-zinc-300 outline-none">
                    <option>12px</option>
                    <option selected>14px</option>
                    <option>16px</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 text-[10px] text-zinc-500 font-bold uppercase">Tab Indentation</label>
                  <select className="w-full bg-[#09090b] border border-zinc-800 rounded p-1.5 text-zinc-300 outline-none">
                    <option selected>2 spaces</option>
                    <option>4 spaces</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Center Panel (Tabs + Editor + Terminal) */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Tab bar header */}
          <div className="h-9 border-b border-zinc-800 bg-[#0f0f11] flex items-center px-2 gap-1 overflow-x-auto min-h-[36px]">
            {openTabs.map((tabPath) => {
              const fileName = tabPath.split('/').pop() || 'Untitled';
              const isActive = activeTab === tabPath;
              return (
                <div
                  key={tabPath}
                  onClick={() => useWorkspaceStore.setState({ activeTab: tabPath })}
                  className={`group flex items-center gap-2 px-3 py-1.5 rounded-t text-xs font-semibold cursor-pointer transition-all ${
                    isActive ? 'bg-[#09090b] text-zinc-100 border-t border-indigo-400' : 'text-zinc-500 hover:text-zinc-350 hover:bg-zinc-900/40'
                  }`}
                >
                  <span>{fileName}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      closeFile(tabPath);
                    }}
                    className="opacity-0 group-hover:opacity-100 hover:text-zinc-200 transition-opacity p-0.5 rounded"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Monaco Editor Canvas container */}
          <div className="flex-1 min-h-0 relative">
            <MonacoEditorWrapper />
          </div>

          {/* Lower Terminal Console drawer */}
          <div className="h-48 min-h-[120px]">
            <TerminalPanel logs={terminalLogs} onClear={() => setTerminalLogs([])} />
          </div>
        </div>

        {/* Right Sidebar AI helper */}
        <div className="w-80 min-w-[280px]">
          <AIAssistant />
        </div>
      </div>
    </div>
  );
};

export default WorkspaceLayout;
