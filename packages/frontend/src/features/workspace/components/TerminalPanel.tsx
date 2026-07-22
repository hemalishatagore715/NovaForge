import React, { useEffect, useRef } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';

interface TerminalPanelProps {
  logs: string[];
  onClear?: () => void;
}

export const TerminalPanel: React.FC<TerminalPanelProps> = ({ logs, onClear }) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);

  useEffect(() => {
    if (!terminalRef.current) return;

    // Instantiate Xterm Terminal with premium dark colors
    const term = new Terminal({
      cursorBlink: true,
      fontSize: 13,
      fontFamily: "'Fira Code', 'Courier New', monospace",
      theme: {
        background: '#09090b', // neutral-950
        foreground: '#f4f4f5', // neutral-100
        cursor: '#a1a1aa', // neutral-400
        selectionBackground: '#27272a',
        black: '#09090b',
        red: '#ef4444',
        green: '#22c55e',
        yellow: '#eab308',
        blue: '#3b82f6',
        magenta: '#d946ef',
        cyan: '#06b6d4',
        white: '#f4f4f5'
      },
      convertEol: true,
      rows: 10
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    fitAddon.fit();

    // Print baseline helper message
    term.writeln('\x1b[1;36mNovaCode Sandboxed Runtime Environment\x1b[0m');
    term.writeln('Standard input and outputs will be streamed below.\n');

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    // Handle resizing
    const handleResize = () => {
      fitAddon.fit();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      term.dispose();
    };
  }, []);

  // Sync incoming logs to the terminal view
  useEffect(() => {
    const term = xtermRef.current;
    if (!term) return;

    // Reset terminal screen on empty logs
    if (logs.length === 0) {
      term.clear();
      term.writeln('\x1b[1;36mNovaCode Sandboxed Runtime Environment\x1b[0m');
      term.writeln('Standard input and outputs will be streamed below.\n');
      return;
    }

    // Clear and write full log buffer
    term.clear();
    logs.forEach((log) => {
      term.writeln(log);
    });
  }, [logs]);

  return (
    <div className="w-full h-full flex flex-col bg-[#09090b] border-t border-zinc-800">
      {/* Terminal Title Bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#0f0f11] border-b border-zinc-800 text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="font-semibold text-zinc-300">SANDBOX TERMINAL</span>
        </div>
        <div className="flex items-center gap-2">
          {onClear && (
            <button
              onClick={onClear}
              className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors font-medium"
            >
              Clear Console
            </button>
          )}
        </div>
      </div>
      
      {/* Terminal Mount Node */}
      <div ref={terminalRef} className="flex-1 w-full p-2 overflow-hidden bg-[#09090b]" />
    </div>
  );
};

export default TerminalPanel;
