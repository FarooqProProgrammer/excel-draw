export interface DrawingMetadata {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  userId?: string;
  thumbnail?: string; // Data URL or storage URL
  source: 'local' | 'firebase' | 'googledrive';
}

export interface ExcalidrawFileData {
  id: string;
  title: string;
  elements: any[];
  appState?: Record<string, any>;
  files?: Record<string, any>;
  createdAt: number;
  updatedAt: number;
  userId?: string;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  isAnonymous: boolean;
}
