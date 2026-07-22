import React, { useState } from 'react';
import axios from 'axios';
import { useWorkspaceStore } from '../../../store/workspaceStore';
import { Sparkles, Bug, FileText, Send } from 'lucide-react';

export const AIAssistant: React.FC = () => {
  const { currentProject, activeTab, fileContents } = useWorkspaceStore();
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    { role: 'assistant', text: "Hello! I'm your AetherAI assistant. Select an action below or ask me anything about your project." }
  ]);
  const [input, setInput] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [activeTabMode, setActiveTabMode] = useState<'chat' | 'system' | 'algo'>('chat');

  const activeContent = activeTab ? fileContents[activeTab] || '' : '';

  const triggerAIAction = async (action: 'explain' | 'debug' | 'generate' | 'design' | 'algorithm', customPrompt?: string) => {
    if (!currentProject) return;
    setIsPending(true);

    const payload: Record<string, any> = {
      projectId: currentProject._id,
      activeFilePath: activeTab || '/index.js',
      activeFileContent: activeContent
    };

    let endpoint = `/ai/${action}`;
    
    if (action === 'explain') {
      // explainCode
      setMessages(prev => [...prev, { role: 'user', text: `Explain the current file (${activeTab || 'index.js'})` }]);
    } else if (action === 'debug') {
      const errorMsg = window.prompt("Enter error message or diagnostics details to resolve:") || "Syntax error or unexpected crash";
      payload.errorMsg = errorMsg;
      setMessages(prev => [...prev, { role: 'user', text: `Debug code: "${errorMsg}"` }]);
    } else if (action === 'generate') {
      const prompt = customPrompt || input;
      payload.prompt = prompt;
      setMessages(prev => [...prev, { role: 'user', text: `Generate code: ${prompt}` }]);
    } else if (action === 'design') {
      const requirements = customPrompt || input;
      payload.requirements = requirements;
      endpoint = '/ai/design';
      setMessages(prev => [...prev, { role: 'user', text: `Design Architecture: ${requirements}` }]);
    } else if (action === 'algorithm') {
      const topic = customPrompt || input;
      payload.topic = topic;
      endpoint = '/ai/algorithm';
      setMessages(prev => [...prev, { role: 'user', text: `Generate Algorithm steps for: ${topic}` }]);
    }

    try {
      const response = await axios.post(`http://localhost:5000/api/v1${endpoint}`, payload, {
        withCredentials: true,
        headers: {
          Authorization: axios.defaults.headers.common['Authorization'] || ''
        }
      });

      const reply = response.data.data.explanation || response.data.data.fix || response.data.data.code || response.data.data.design || response.data.data.result;
      setMessages(prev => [...prev, { role: 'assistant', text: reply }]);
      setInput('');
    } catch (err: any) {
      setMessages(prev => [...prev, { role: 'assistant', text: `AI request failed: ${err.response?.data?.error?.message || err.message}` }]);
    } finally {
      setIsPending(false);
    }
  };

  const handleSend = () => {
    if (!input.trim()) return;
    if (activeTabMode === 'system') {
      triggerAIAction('design', input);
    } else if (activeTabMode === 'algo') {
      triggerAIAction('algorithm', input);
    } else {
      triggerAIAction('generate', input);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0f0f11] text-zinc-300 border-l border-zinc-800">
      {/* Tab Switcher Headers */}
      <div className="flex border-b border-zinc-800 bg-[#09090b] text-[10px] font-bold tracking-wider">
        <button
          onClick={() => setActiveTabMode('chat')}
          className={`flex-1 py-2 text-center transition-all ${activeTabMode === 'chat' ? 'text-zinc-100 border-b border-zinc-200' : 'text-zinc-500 hover:text-zinc-300'}`}
        >
          CO-DEV
        </button>
        <button
          onClick={() => setActiveTabMode('system')}
          className={`flex-1 py-2 text-center transition-all ${activeTabMode === 'system' ? 'text-zinc-100 border-b border-zinc-200' : 'text-zinc-500 hover:text-zinc-300'}`}
        >
          DESIGNER
        </button>
        <button
          onClick={() => setActiveTabMode('algo')}
          className={`flex-1 py-2 text-center transition-all ${activeTabMode === 'algo' ? 'text-zinc-100 border-b border-zinc-200' : 'text-zinc-500 hover:text-zinc-300'}`}
        >
          ALGORITHMS
        </button>
      </div>

      {/* Main Action buttons row */}
      <div className="p-3 border-b border-zinc-800 bg-[#0c0c0e] flex flex-wrap gap-1.5 justify-between">
        <button
          onClick={() => triggerAIAction('explain')}
          disabled={!activeTab || isPending}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 text-xs text-zinc-300 transition-colors disabled:opacity-40"
        >
          <FileText className="w-3.5 h-3.5" /> Explain File
        </button>
        
        <button
          onClick={() => triggerAIAction('debug')}
          disabled={!activeTab || isPending}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 text-xs text-rose-400/90 hover:text-rose-400 transition-colors disabled:opacity-40"
        >
          <Bug className="w-3.5 h-3.5" /> Debug
        </button>
      </div>

      {/* Message Output window */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0 select-text">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex gap-3 text-xs leading-relaxed ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`p-3 rounded-lg max-w-[85%] ${
              msg.role === 'user' 
                ? 'bg-zinc-800 text-zinc-100' 
                : 'bg-zinc-900/60 border border-zinc-800 text-zinc-300 font-mono whitespace-pre-wrap'
            }`}>
              {msg.role === 'assistant' && (
                <div className="flex items-center gap-1 mb-1.5 text-[10px] font-bold text-indigo-400 uppercase tracking-widest">
                  <Sparkles className="w-3 h-3" /> AetherAI
                </div>
              )}
              {msg.text}
            </div>
          </div>
        ))}
        {isPending && (
          <div className="flex justify-start gap-3 text-xs animate-pulse">
            <div className="p-3 rounded-lg bg-zinc-900/40 border border-zinc-850 text-zinc-500 font-mono">
              Thinking and generating responses...
            </div>
          </div>
        )}
      </div>

      {/* Input Prompt bar */}
      <div className="p-3 border-t border-zinc-850 bg-[#09090b]">
        <div className="flex items-center gap-2 rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-1.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={
              activeTabMode === 'system' 
                ? 'Describe requirements (e.g. chat app)...' 
                : activeTabMode === 'algo'
                ? 'Topic (e.g. Quick Sort)...'
                : 'Ask AI to generate or review code...'
            }
            className="flex-1 bg-transparent border-0 outline-none text-xs text-zinc-200 placeholder-zinc-500"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isPending}
            className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 disabled:opacity-40 transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;
