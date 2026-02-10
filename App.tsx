import React, { useState, useEffect, useRef } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { LogEntry, MediaFile, ProcessingState } from './types';
import { Terminal } from './components/Terminal';
import { VideoPlayer } from './components/VideoPlayer';
import { ActionPanel } from './components/ActionPanel';
import { Loader2, Clapperboard, Upload, AlertCircle, FileUp } from 'lucide-react';

export default function App() {
  const [ffmpeg, setFFmpeg] = useState<FFmpeg | null>(null);
  const [state, setState] = useState<ProcessingState>({
    isLoaded: false,
    isLoading: true,
    isProcessing: false,
    progress: 0,
  });
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [inputVideo, setInputVideo] = useState<MediaFile | null>(null);
  const [outputVideo, setOutputVideo] = useState<MediaFile | null>(null);
  
  const ffmpegRef = useRef<FFmpeg>(new FFmpeg());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addLog = (type: LogEntry['type'], message: string) => {
    setLogs(prev => [...prev, { type, message, timestamp: Date.now() }]);
  };

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setState(prev => ({ ...prev, isLoading: true }));
    const ffmpegInstance = ffmpegRef.current;

    ffmpegInstance.on('log', ({ message }) => {
      // Filter out overly verbose frame logs to keep UI clean, but keep errors/info
      if (!message.startsWith('frame=') && !message.startsWith('size=')) {
          addLog('info', message);
      }
    });

    ffmpegInstance.on('progress', ({ progress }) => {
      // ffmpeg.wasm progress is 0-1
      setState(prev => ({ ...prev, progress: Math.max(0, Math.min(1, progress)) }));
    });

    try {
      // Explicitly load the core and worker to avoid CORS/CDN issues
      const coreBaseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
      const ffmpegBaseURL = 'https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/esm';

      addLog('info', 'Downloading FFmpeg core and worker...');

      const coreURL = await toBlobURL(`${coreBaseURL}/ffmpeg-core.js`, 'text/javascript');
      const wasmURL = await toBlobURL(`${coreBaseURL}/ffmpeg-core.wasm`, 'application/wasm');
      const workerURL = await toBlobURL(`${ffmpegBaseURL}/worker.js`, 'text/javascript');

      await ffmpegInstance.load({
        coreURL,
        wasmURL,
        workerURL, 
      });

      setFFmpeg(ffmpegInstance);
      setState(prev => ({ ...prev, isLoaded: true, isLoading: false }));
      addLog('success', 'FFmpeg core loaded successfully.');
    } catch (error: any) {
      console.error(error);
      setState(prev => ({ ...prev, isLoading: false }));
      addLog('error', `Failed to load FFmpeg: ${error.message}`);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !ffmpeg) return;

    // Reset previous state
    setOutputVideo(null);
    setState(prev => ({ ...prev, progress: 0 }));
    
    // Clean up old memory if needed
    if (inputVideo) {
      try { await ffmpeg.deleteFile(inputVideo.name); } catch (e) {}
    }

    try {
      const fileType = file.type.startsWith('image/') ? 'image' : file.type.startsWith('audio/') ? 'audio' : 'video';
      
      // Load file into FFmpeg FS
      const fileData = await fetchFile(file);
      await ffmpeg.writeFile(file.name, fileData);
      
      setInputVideo({
        name: file.name,
        url: URL.createObjectURL(file),
        type: fileType,
        size: file.size,
        blob: file
      });
      
      addLog('success', `File loaded: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`);
    } catch (error: any) {
      addLog('error', `Error loading file: ${error.message}`);
    }
  };

  const parseArgs = (str: string): string[] => {
    // Regex to split by spaces but keep quotes intact
    const regex = /[^\s"]+|"([^"]*)"/gi;
    const args = [];
    let match;
    while ((match = regex.exec(str)) !== null) {
      // If it matches a quoted string, pick group 1, else match[0]
      args.push(match[1] ? match[1] : match[0]);
    }
    return args;
  };

  const parseOutputFilename = (args: string[]): string => {
    // Simple heuristic: the last argument is usually the output
    // Unless there are flags at the end, but standard ffmpeg usage puts output last.
    if (args.length === 0) return 'output.mp4';
    return args[args.length - 1];
  };

  const runCommand = async (argsString: string) => {
    if (!ffmpeg || !inputVideo) return;

    setState(prev => ({ ...prev, isProcessing: true, progress: 0 }));
    setOutputVideo(null); // Clear previous output
    
    const argsArray = parseArgs(argsString);
    const outputFilename = parseOutputFilename(argsArray);
    
    const fullArgs = ['-i', inputVideo.name, ...argsArray];

    addLog('command', `ffmpeg ${fullArgs.join(' ')}`);

    try {
      // Execute
      const result = await ffmpeg.exec(fullArgs);
      
      if (result === 0) {
        addLog('success', 'Processing complete!');
        
        try {
            // Read the output file
            const data = await ffmpeg.readFile(outputFilename);
            
            // Determine Mime Type
            let mimeType = 'video/mp4';
            if (outputFilename.match(/\.mp3$/i)) mimeType = 'audio/mpeg';
            if (outputFilename.match(/\.wav$/i)) mimeType = 'audio/wav';
            if (outputFilename.match(/\.gif$/i)) mimeType = 'image/gif';
            if (outputFilename.match(/\.png$/i)) mimeType = 'image/png';
            if (outputFilename.match(/\.jpg|jpeg$/i)) mimeType = 'image/jpeg';
            if (outputFilename.match(/\.mkv$/i)) mimeType = 'video/x-matroska';

            const blob = new Blob([data], { type: mimeType });
            const url = URL.createObjectURL(blob);
            
            const type = mimeType.startsWith('image') ? 'image' : mimeType.startsWith('audio') ? 'audio' : 'video';

            setOutputVideo({
            name: outputFilename,
            url,
            type,
            size: blob.size,
            blob
            });
        } catch (readError) {
             addLog('error', `Could not read output file "${outputFilename}". Did the command generate it?`);
        }
      } else {
        addLog('error', 'FFmpeg exited with error code ' + result);
      }
    } catch (error: any) {
      addLog('error', `Execution failed: ${error.message}`);
    } finally {
      setState(prev => ({ ...prev, isProcessing: false }));
    }
  };

  const downloadOutput = () => {
    if (!outputVideo) return;
    const a = document.createElement('a');
    a.href = outputVideo.url;
    a.download = outputVideo.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const triggerUpload = () => fileInputRef.current?.click();

  if (!state.isLoaded && state.isLoading) {
    return (
      <div className="h-screen w-screen bg-studio-900 flex flex-col items-center justify-center text-studio-400 gap-4 font-sans">
        <Loader2 size={48} className="animate-spin text-studio-accent" />
        <div className="text-xl font-light tracking-wide text-white">Initializing Engine</div>
        <div className="text-sm opacity-50">Loading ffmpeg.wasm core (~30MB)</div>
      </div>
    );
  }

  if (!state.isLoaded && !state.isLoading) {
    return (
      <div className="h-screen w-screen bg-studio-900 flex flex-col items-center justify-center text-red-400 gap-4 font-sans">
        <AlertCircle size={48} />
        <div className="text-xl font-bold">Failed to Load Engine</div>
        <p className="max-w-md text-center text-studio-400">Your browser may not support the required features (SharedArrayBuffer) or a network error occurred. Please check your connection and reload.</p>
        <button onClick={load} className="px-6 py-2 bg-studio-700 hover:bg-studio-600 text-white rounded transition-colors font-medium">Retry</button>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-studio-900 text-slate-200 font-sans">
      {/* Header */}
      <header className="h-16 border-b border-studio-700 flex items-center px-6 bg-studio-900/95 backdrop-blur shrink-0 justify-between z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-studio-accent rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Clapperboard className="text-white" size={18} />
          </div>
          <h1 className="font-bold text-xl tracking-tight text-white">FFmpeg Studio <span className="text-studio-accent">AI</span></h1>
        </div>
        
        <div className="flex items-center gap-4">
            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                onChange={handleFileUpload}
                accept="video/*,audio/*,image/*"
            />
            <button 
                onClick={triggerUpload}
                disabled={state.isProcessing}
                className="flex items-center gap-2 px-4 py-2 bg-studio-800 hover:bg-studio-700 border border-studio-600 hover:border-studio-500 rounded text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <FileUp size={16} />
                <span>Upload Media</span>
            </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Column: Media Preview */}
        <div className="w-1/2 flex flex-col p-4 gap-4 border-r border-studio-800 bg-studio-900/50">
           <div className="flex-1 h-1/2">
             <VideoPlayer 
                file={inputVideo} 
                label="Input Source" 
             />
           </div>
           <div className="flex-1 h-1/2">
             <VideoPlayer 
                file={outputVideo} 
                label="Output Result" 
             />
           </div>
        </div>

        {/* Right Column: Controls & Terminal */}
        <div className="w-1/2 flex flex-col p-4 gap-4 bg-studio-900">
           <div className="flex-1 min-h-[400px]">
             <ActionPanel 
                inputFile={inputVideo?.name || null}
                onRunCommand={runCommand}
                isProcessing={state.isProcessing}
                progress={state.progress}
                onDownload={downloadOutput}
                hasOutput={!!outputVideo}
             />
           </div>
           <div className="h-64 shrink-0">
             <Terminal 
                logs={logs} 
                onClear={() => setLogs([])} 
             />
           </div>
        </div>
      </div>
    </div>
  );
}