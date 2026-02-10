export interface LogEntry {
  type: 'info' | 'error' | 'success' | 'command';
  message: string;
  timestamp: number;
}

export interface ProcessingState {
  isLoaded: boolean;
  isLoading: boolean;
  isProcessing: boolean;
  progress: number; // 0 to 1
}

export interface MediaFile {
  name: string;
  url: string;
  type: 'video' | 'audio' | 'image';
  size: number;
  blob: Blob;
}

export enum TabOption {
  QUICK_ACTIONS = 'QUICK_ACTIONS',
  AI_COMMAND = 'AI_COMMAND',
  MANUAL = 'MANUAL'
}
