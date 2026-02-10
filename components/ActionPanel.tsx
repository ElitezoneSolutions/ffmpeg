import React, { useState, useEffect } from 'react';
import { TabOption } from '../types';
import { generateFFmpegCommand } from '../services/geminiService';
import { Wand2, Zap, Terminal as TerminalIcon, Play, Download, Loader2 } from 'lucide-react';

interface ActionPanelProps {
  inputFile: string | null;
  onRunCommand: (args: string) => void;
  isProcessing: boolean;
  progress: number;
  onDownload: () => void;
  hasOutput: boolean;
}

export const ActionPanel: React.FC<ActionPanelProps> = ({ 
  inputFile, 
  onRunCommand, 
  isProcessing, 
  progress,
  onDownload,
  hasOutput
}) => {
  const [activeTab, setActiveTab] = useState<TabOption>(TabOption.QUICK_ACTIONS);
  const [aiPrompt, setAiPrompt] = useState('');
  const [manualCmd, setManualCmd] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCmd, setGeneratedCmd] = useState('');

  // Reset states when input file changes
  useEffect(() => {
    setGeneratedCmd('');
    setAiPrompt('');
  }, [inputFile]);

  const handleAiGenerate = async () => {
    if (!inputFile || !aiPrompt.trim()) return;
    setIsGenerating(true);
    try {
      const cmd = await generateFFmpegCommand(aiPrompt, inputFile);
      setGeneratedCmd(cmd);
    } catch (error) {
      console.error(error);
      // Parent should handle global error logging via a prop if strictly needed, 
      // but simpler to handle UI state here.
      setGeneratedCmd("Error generating command. Try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const executeCommand = (cmdArgs: string) => {
    if (!inputFile || isProcessing) return;
    onRunCommand(cmdArgs);
  };

  const quickActions = [
    { name: 'Convert to MP4', args: '-c:v libx264 -c:a aac output.mp4' },
    { name: 'Convert to MP3', args: '-vn -acodec libmp3lame -q:a 2 audio.mp3' },
    { name: 'Extract GIF (5s)', args: '-t 5 -vf "fps=10,scale=320:-1:flags=lanczos" output.gif' },
    { name: 'Compress (720p)', args: '-vf scale=-1:720 -c:v libx264 -crf 23 output.mp4' },
    { name: 'Speed Up (2x)', args: '-filter:v "setpts=0.5*PTS" output.mp4' },
    { name: 'Remove Audio', args: '-c copy -an output.mp4' },
  ];

  const isDisabled = !inputFile || isProcessing;

  return (
    <div className="flex flex-col h-full bg-studio-800 rounded-lg border border-studio-700 shadow-xl overflow-hidden">
      {/* Tabs */}
      <div className="flex border-b border-studio-700">
        <button
          onClick={() => setActiveTab(TabOption.QUICK_ACTIONS)}
          className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors ${activeTab === TabOption.QUICK_ACTIONS ? 'bg-studio-700 text-white' : 'text-studio-400 hover:text-studio-200 hover:bg-studio-700/50'}`}
        >
          <Zap size={14} /> Quick
        </button>
        <button
          onClick={() => setActiveTab(TabOption.AI_COMMAND)}
          className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors ${activeTab === TabOption.AI_COMMAND ? 'bg-studio-700 text-white' : 'text-studio-400 hover:text-studio-200 hover:bg-studio-700/50'}`}
        >
          <Wand2 size={14} /> AI Magic
        </button>
        <button
          onClick={() => setActiveTab(TabOption.MANUAL)}
          className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors ${activeTab === TabOption.MANUAL ? 'bg-studio-700 text-white' : 'text-studio-400 hover:text-studio-200 hover:bg-studio-700/50'}`}
        >
          <TerminalIcon size={14} /> Manual
        </button>
      </div>

      <div className="flex-1 p-6 overflow-y-auto">
        {!inputFile ? (
          <div className="h-full flex flex-col items-center justify-center text-studio-500 text-center">
            <p className="mb-2">Please upload a file to begin.</p>
          </div>
        ) : (
          <>
            {activeTab === TabOption.QUICK_ACTIONS && (
              <div className="grid grid-cols-2 gap-3">
                {quickActions.map((action, i) => (
                  <button
                    key={i}
                    onClick={() => executeCommand(action.args)}
                    disabled={isDisabled}
                    className="p-3 bg-studio-700 hover:bg-studio-600 active:bg-studio-500 rounded text-left transition-all border border-studio-600 hover:border-studio-500 disabled:opacity-50 disabled:cursor-not-allowed group"
                  >
                    <div className="text-sm font-medium text-studio-200 group-hover:text-white mb-1">{action.name}</div>
                    <div className="text-[10px] text-studio-500 font-mono truncate">{action.args}</div>
                  </button>
                ))}
              </div>
            )}

            {activeTab === TabOption.AI_COMMAND && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-studio-400 mb-2 uppercase">Describe what you want</label>
                  <textarea
                    value={aiPrompt}
                    // Fix: Cast target to any to access value property
                    onChange={(e) => setAiPrompt((e.target as any).value)}
                    placeholder="e.g., Turn this video into a black and white slow motion clip..."
                    className="w-full h-24 bg-studio-900 border border-studio-600 rounded p-3 text-sm text-studio-200 focus:outline-none focus:border-studio-accent placeholder-studio-600 resize-none"
                    disabled={isDisabled}
                  />
                  <div className="flex justify-end mt-2">
                    <button
                      onClick={handleAiGenerate}
                      disabled={isGenerating || isDisabled || !aiPrompt.trim()}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded flex items-center gap-2 transition-colors disabled:opacity-50"
                    >
                      {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />}
                      GENERATE COMMAND
                    </button>
                  </div>
                </div>

                {generatedCmd && (
                  <div className="bg-studio-900 rounded p-3 border border-studio-700 animate-in fade-in slide-in-from-top-2">
                    <div className="text-[10px] text-studio-500 uppercase font-semibold mb-1">Generated Command</div>
                    <code className="block text-xs text-green-400 font-mono break-all mb-3">
                      ffmpeg -i {inputFile} {generatedCmd}
                    </code>
                    <button
                      onClick={() => executeCommand(generatedCmd)}
                      disabled={isDisabled}
                      className="w-full py-2 bg-studio-700 hover:bg-green-600 hover:text-white text-studio-300 rounded text-xs font-bold transition-colors flex items-center justify-center gap-2"
                    >
                      <Play size={14} /> RUN COMMAND
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === TabOption.MANUAL && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-studio-400 mb-2 uppercase">FFmpeg Arguments</label>
                  <div className="relative">
                    <div className="absolute left-3 top-3 text-studio-500 font-mono text-sm select-none">
                      ffmpeg -i {inputFile}
                    </div>
                    <input
                      type="text"
                      value={manualCmd}
                      // Fix: Cast target to any to access value property
                      onChange={(e) => setManualCmd((e.target as any).value)}
                      placeholder="-c:v libx264 output.mp4"
                      className="w-full bg-studio-900 border border-studio-600 rounded p-3 pl-[40%] text-sm font-mono text-studio-200 focus:outline-none focus:border-studio-accent"
                      disabled={isDisabled}
                    />
                  </div>
                  <p className="text-[10px] text-studio-500 mt-2">
                    Enter arguments only. The input file is automatically prepended.
                  </p>
                </div>
                <button
                  onClick={() => executeCommand(manualCmd)}
                  disabled={isDisabled || !manualCmd.trim()}
                  className="w-full py-2 bg-studio-700 hover:bg-studio-accent text-white rounded text-xs font-bold transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Play size={14} /> EXECUTE
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer / Status Area */}
      <div className="p-4 bg-studio-900 border-t border-studio-700">
        {isProcessing ? (
          <div className="space-y-2">
             <div className="flex justify-between text-xs text-studio-400">
               <span>Processing...</span>
               <span>{(progress * 100).toFixed(0)}%</span>
             </div>
             <div className="h-1.5 w-full bg-studio-700 rounded-full overflow-hidden">
               <div 
                 className="h-full bg-studio-accent transition-all duration-300 ease-out"
                 style={{ width: `${progress * 100}%` }}
               />
             </div>
          </div>
        ) : (
           hasOutput ? (
             <button
               onClick={onDownload}
               className="w-full py-3 bg-studio-success hover:bg-emerald-400 text-white rounded-md font-bold text-sm shadow-lg shadow-emerald-900/20 transition-all flex items-center justify-center gap-2"
             >
               <Download size={16} /> DOWNLOAD RESULT
             </button>
           ) : (
             <div className="text-center text-xs text-studio-600 py-2">
               Ready to process
             </div>
           )
        )}
      </div>
    </div>
  );
};