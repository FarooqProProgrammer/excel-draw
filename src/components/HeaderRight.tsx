import React from 'react';
import { 
  Cloud, 
  FolderOpen, 
  Share2, 
  User as UserIcon, 
  Check, 
  RefreshCw, 
  HardDrive,
  CloudOff
} from 'lucide-react';
import type { UserProfile } from '../types/drawing';

interface HeaderRightProps {
  saveStatus: 'saved' | 'saving' | 'local' | 'error';
  user: UserProfile | null;
  isDriveConnected: boolean;
  onOpenAuth: () => void;
  onOpenDrawings: () => void;
  onOpenGoogleDrive: () => void;
  onOpenExport: () => void;
}

export const HeaderRight: React.FC<HeaderRightProps> = ({
  saveStatus,
  user,
  isDriveConnected,
  onOpenAuth,
  onOpenDrawings,
  onOpenGoogleDrive,
  onOpenExport,
}) => {
  return (
    <div className="fixed top-4 right-4 z-40 flex items-center gap-2">
      <div className="flex items-center gap-1.5 p-1 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 text-xs">
        {/* Save Status Badge */}
        <div className="hidden sm:flex items-center px-1.5">
          {saveStatus === 'saving' && (
            <span className="flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-full font-medium">
              <RefreshCw className="w-3 h-3 animate-spin" /> Saving...
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full font-medium">
              <Check className="w-3 h-3" /> Saved {isDriveConnected ? '& Synced' : ''}
            </span>
          )}
          {saveStatus === 'local' && (
            <span className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full font-medium">
              <HardDrive className="w-3 h-3" /> Local Storage
            </span>
          )}
          {saveStatus === 'error' && (
            <span className="flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 rounded-full font-medium">
              <CloudOff className="w-3 h-3" /> Error
            </span>
          )}
        </div>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 my-auto" />

        {/* My Drawings Gallery */}
        <button
          onClick={onOpenDrawings}
          className="flex items-center gap-1 px-2.5 py-1.5 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
          title="Open Drawings Gallery"
        >
          <FolderOpen className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          <span className="hidden md:inline">Drawings</span>
        </button>

        {/* Google Drive Status Button */}
        <button
          onClick={onOpenGoogleDrive}
          className="flex items-center gap-1 px-2.5 py-1.5 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
          title="Google Drive Storage"
        >
          <Cloud className="w-4 h-4 text-blue-500" />
          <span className="hidden lg:inline">Google Drive</span>
          {isDriveConnected && (
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" title="Connected" />
          )}
        </button>

        {/* Export */}
        <button
          onClick={onOpenExport}
          className="flex items-center gap-1.5 px-3 py-1.5 font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-xl transition shadow-md hover:scale-105 active:scale-95"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>

        {/* Firebase User Profile / Google Sign-In */}
        <button
          onClick={onOpenAuth}
          className="flex items-center gap-1.5 p-1 pr-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition"
          title={user?.email ? `Signed in as ${user.displayName || user.email}` : 'Sign In with Google'}
        >
          {user?.photoURL ? (
            <img src={user.photoURL} alt="Avatar" className="w-5 h-5 rounded-full object-cover" />
          ) : (
            <div className="w-5 h-5 rounded-full bg-purple-100 dark:bg-purple-900/60 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold text-xs">
              {user?.displayName ? user.displayName[0].toUpperCase() : <UserIcon className="w-3 h-3" />}
            </div>
          )}
          <span className="font-semibold text-[11px] text-slate-700 dark:text-slate-200 hidden sm:inline max-w-[80px] truncate">
            {user && !user.isAnonymous ? (user.displayName || 'Account') : 'Sign In'}
          </span>
        </button>
      </div>
    </div>
  );
};
