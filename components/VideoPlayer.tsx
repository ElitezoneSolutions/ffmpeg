import React from 'react';
import { MediaFile } from '../types';
import { Play, FileAudio, Image as ImageIcon, Film } from 'lucide-react';

interface VideoPlayerProps {
  file: MediaFile | null;
  label: string;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ file, label }) => {
  return (
    <div className="flex flex-col h-full bg-studio-800 rounded-lg border border-studio-700 overflow-hidden shadow-lg">
      <div className="px-4 py-2 bg-studio-900 border-b border-studio-700 text-xs font-semibold uppercase tracking-wider text-studio-400">
        {label}
      </div>
      <div className="flex-1 flex items-center justify-center bg-black/40 relative overflow-hidden group">
        {!file ? (
          <div className="text-studio-600 flex flex-col items-center">
            <div className="p-4 rounded-full bg-studio-800 mb-2">
              <Film size={24} />
            </div>
            <span className="text-sm">No Media</span>
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            {file.type === 'video' && (
              <video 
                src={file.url} 
                controls 
                className="max-h-full max-w-full" 
              />
            )}
            {file.type === 'image' && (
              <img 
                src={file.url} 
                alt="Preview" 
                className="max-h-full max-w-full object-contain" 
              />
            )}
            {file.type === 'audio' && (
              <div className="w-full p-8 flex flex-col items-center justify-center">
                <FileAudio size={48} className="text-studio-400 mb-4 animate-pulse" />
                <audio src={file.url} controls className="w-full" />
              </div>
            )}
            
            <div className="absolute top-2 right-2 px-2 py-1 bg-black/60 backdrop-blur text-[10px] rounded text-white opacity-0 group-hover:opacity-100 transition-opacity">
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </div>
          </div>
        )}
      </div>
      {file && (
        <div className="px-4 py-2 bg-studio-800 border-t border-studio-700 text-xs text-studio-400 truncate">
          {file.name}
        </div>
      )}
    </div>
  );
};
