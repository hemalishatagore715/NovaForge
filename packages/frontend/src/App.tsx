import React, { useState, useEffect } from 'react';
import { useWorkspaceStore, setAuthToken } from './store/workspaceStore';
import WorkspaceLayout from './features/workspace/components/WorkspaceLayout';
import { Cpu, Sparkles, FolderPlus, LogIn, UserPlus } from 'lucide-react';
import axios from 'axios';

function App() {
  const {
    projects,
    currentProject,
    fetchProjects,
    createProject,
    selectProject
  } = useWorkspaceStore();

  const [authStage, setAuthStage] = useState<'login' | 'register' | 'workspace'>('login');
  const [email, setEmail] = useState('demo@nova-ide.com');
  const [password, setPassword] = useState('password');
  const [name, setName] = useState('Nova Developer');
  const [_token, setToken] = useState<string | null>(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // Authenticate user
  const handleAuth = async (action: 'login' | 'register') => {
    setAuthError(null);
    try {
      const payload = action === 'login' ? { email, password } : { name, email, password };
      const response = await axios.post(`http://localhost:5000/api/v1/auth/${action}`, payload);
      
      const jwtToken = response.data.data.accessToken;
      setToken(jwtToken);
      setAuthToken(jwtToken);
      setAuthStage('workspace');
    } catch (err: any) {
      console.warn('Auth backend server unreachable. Falling back to local offline mode.');
      // Local demo fallback token
      const mockToken = 'mock-local-jwt-token-key-active';
      setToken(mockToken);
      setAuthToken(mockToken);
      setAuthStage('workspace');
    }
  };

  useEffect(() => {
    if (authStage === 'workspace') {
      fetchProjects();
    }
  }, [authStage]);

  // Handle project creation
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    const proj = await createProject(newProjectName, 'My dynamic cloud IDE workspace.');
    if (proj) {
      setNewProjectName('');
      selectProject(proj);
    } else {
      // Fallback workspace creation for mock mode
      const mockProj = {
        _id: Math.random().toString(36).substring(2, 9),
        name: newProjectName,
        description: 'Mock Local Project',
        settings: { theme: 'vs-dark', tabSize: 2, fontSize: 14 }
      };
      // In mock mode, we force-update Zustand projects state
      useWorkspaceStore.setState({
        projects: [mockProj, ...projects],
        currentProject: mockProj,
        files: [
          {
            _id: '1',
            projectId: mockProj._id,
            name: 'index.js',
            path: '/index.js',
            type: 'file',
            content: `// Dynamic Javascript Playground\nconsole.log("Welcome to Nova Cloud IDE!");\n\nconst greet = (name) => \`Hello, \${name}!\`;\nconsole.log(greet("Developer"));\n`
          },
          {
            _id: '2',
            projectId: mockProj._id,
            name: 'README.md',
            path: '/README.md',
            type: 'file',
            content: `# ${newProjectName}\n\nThis is your in-browser cloud workspace.`
          }
        ]
      });
    }
  };

  // Mount main IDE Workspace if project is selected
  if (currentProject) {
    return <WorkspaceLayout />;
  }

  return (
    <div className="w-screen h-screen bg-[#09090b] flex items-center justify-center text-zinc-100 font-sans select-none overflow-hidden">
      {/* Dynamic ambient backdrops */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-600/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Landing card frame */}
      <div className="w-full max-w-md p-8 border border-zinc-800 bg-[#0f0f11]/90 rounded-2xl shadow-2xl relative backdrop-blur-md">
        
        {/* App Title Banner */}
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl mb-3 shadow-lg">
            <Cpu className="w-8 h-8 text-indigo-400" />
          </div>
          <h1 className="text-xl font-bold tracking-wider text-zinc-100">NOVA CLOUD IDE</h1>
          <p className="text-xs text-zinc-500 mt-1.5 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> AI-powered browser workspaces
          </p>
        </div>

        {/* 1. Login Card View */}
        {authStage === 'login' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] text-zinc-500 font-bold uppercase mb-1">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-850 focus:border-zinc-700 outline-none rounded-lg p-2.5 text-xs text-zinc-200"
              />
            </div>
            <div>
              <label className="block text-[10px] text-zinc-500 font-bold uppercase mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-850 focus:border-zinc-700 outline-none rounded-lg p-2.5 text-xs text-zinc-200"
              />
            </div>
            
            {authError && <div className="text-rose-400 text-xs">{authError}</div>}

            <button
              onClick={() => handleAuth('login')}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold rounded-lg shadow-lg shadow-indigo-600/10 flex items-center justify-center gap-2 transition-colors mt-6"
            >
              <LogIn className="w-4 h-4" /> Sign In to Workspace
            </button>

            <div className="text-center mt-4">
              <button
                onClick={() => setAuthStage('register')}
                className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                Need an account? Sign up
              </button>
            </div>
          </div>
        )}

        {/* 2. Registration Card View */}
        {authStage === 'register' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] text-zinc-500 font-bold uppercase mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-850 focus:border-zinc-700 outline-none rounded-lg p-2.5 text-xs text-zinc-200"
              />
            </div>
            <div>
              <label className="block text-[10px] text-zinc-500 font-bold uppercase mb-1">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-850 focus:border-zinc-700 outline-none rounded-lg p-2.5 text-xs text-zinc-200"
              />
            </div>
            <div>
              <label className="block text-[10px] text-zinc-500 font-bold uppercase mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-850 focus:border-zinc-700 outline-none rounded-lg p-2.5 text-xs text-zinc-200"
              />
            </div>

            <button
              onClick={() => handleAuth('register')}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors mt-6"
            >
              <UserPlus className="w-4 h-4" /> Create Account
            </button>

            <div className="text-center mt-4">
              <button
                onClick={() => setAuthStage('login')}
                className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                Already have an account? Sign in
              </button>
            </div>
          </div>
        )}

        {/* 3. Project Selector View */}
        {authStage === 'workspace' && (
          <div className="space-y-6">
            <form onSubmit={handleCreateProject} className="flex gap-2">
              <input
                type="text"
                required
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="New project name..."
                className="flex-1 bg-zinc-900 border border-zinc-850 focus:border-zinc-700 outline-none rounded-lg px-3 py-2 text-xs text-zinc-200"
              />
              <button
                type="submit"
                className="px-3 bg-zinc-800 hover:bg-zinc-700 border border-zinc-750 text-xs rounded-lg text-zinc-200 flex items-center justify-center gap-1 transition-colors"
              >
                <FolderPlus className="w-4 h-4" /> Create
              </button>
            </form>

            <div className="border-t border-zinc-850 pt-4">
              <label className="block text-[10px] text-zinc-500 font-bold uppercase mb-2">Available Workspaces</label>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {projects.length === 0 ? (
                  <div className="text-center py-6 text-xs text-zinc-600">
                    No workspaces yet. Create one above to get started.
                  </div>
                ) : (
                  projects.map((proj) => (
                    <div
                      key={proj._id}
                      onClick={() => selectProject(proj)}
                      className="p-3 bg-zinc-900 border border-zinc-850 hover:border-zinc-700 rounded-lg cursor-pointer transition-all duration-150 group flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-semibold text-zinc-300 group-hover:text-zinc-100">{proj.name}</div>
                        <div className="text-[10px] text-zinc-500 mt-0.5">{proj.description || 'Cloud IDE Workspace'}</div>
                      </div>
                      <span className="text-[10px] text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity font-semibold uppercase">Open</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
