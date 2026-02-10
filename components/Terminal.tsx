import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types';
import { Terminal as TerminalIcon, Trash2 } from 'lucide-react';

interface TerminalProps {
  logs: LogEntry[];
  onClear: () => void;
}

export const Terminal: React.FC<TerminalProps> = ({ logs, onClear }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      // Fix: Cast to any to bypass missing type definitions
      (scrollRef.current as any).scrollTop = (scrollRef.current as any).scrollHeight;
    }
  }, [logs]);

  return (
    <div className="flex flex-col h-64 md:h-full bg-studio-800 rounded-lg border border-studio-700 overflow-hidden font-mono text-sm shadow-xl">
      <div className="flex items-center justify-between px-4 py-2 bg-studio-900 border-b border-studio-700">
        <div className="flex items-center space-x-2 text-studio-400">
          <TerminalIcon size={14} />
          <span className="font-semibold text-xs uppercase tracking-wider">System Logs</span>
        </div>
        <button 
          onClick={onClear}
          className="text-studio-500 hover:text-red-400 transition-colors"
          title="Clear Logs"
        >
          <Trash2 size={14} />
        </button>
      </div>
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-1 scrollbar-thin scrollbar-thumb-studio-600 scrollbar-track-transparent"
      >
        {logs.length === 0 && (
          <div className="text-studio-600 italic">Waiting for input...</div>
        )}
        {logs.map((log, index) => (
          <div key={index} className={`break-all ${getLogColor(log.type)}`}>
            <span className="opacity-50 text-[10px] mr-2">[{formatTime(log.timestamp)}]</span>
            {log.type === 'command' && <span className="text-purple-400 mr-2">$</span>}
            {log.message}
          </div>
        ))}
      </div>
    </div>
  );
};

const getLogColor = (type: LogEntry['type']) => {
  switch (type) {
    case 'error': return 'text-red-400';
    case 'success': return 'text-green-400';
    case 'command': return 'text-purple-300 font-bold';
    default: return 'text-studio-300';
  }
};

const formatTime = (ts: number) => {
  return new Date(ts).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
};