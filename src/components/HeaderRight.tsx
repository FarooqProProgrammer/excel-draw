/* Hallmark · component: header-right · genre: modern-minimal · theme: Coral-Soft
 * states: default · hover · focus · active · disabled
 * contrast: pass (48)
 */
import React from 'react';
import { 
  Cloud, 
  FolderKanban, 
  Share2, 
  User as UserIcon, 
  Check, 
  Loader2, 
  HardDrive,
  AlertCircle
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
    <div aria-label="Canvas Actions" className="flex items-center gap-2 select-none">
      <div className="flex items-center gap-1.5 p-1 rounded-2xl hallmark-dock text-xs">
        {/* Status Indicator */}
        <div className="hidden sm:flex items-center px-2 py-1">
          {saveStatus === 'saving' && (
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--color-neutral)] font-medium">
              <Loader2 className="w-3 h-3 animate-spin text-[var(--color-accent)]" /> 
              <span>Saving…</span>
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--color-success)] font-medium">
              <Check className="w-3 h-3" /> 
              <span>{isDriveConnected ? 'Synced to Drive' : 'Saved'}</span>
            </span>
          )}
          {saveStatus === 'local' && (
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--color-neutral)] font-medium">
              <HardDrive className="w-3 h-3 opacity-70" /> 
              <span>Saved locally</span>
            </span>
          )}
          {saveStatus === 'error' && (
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--color-danger)] font-medium">
              <AlertCircle className="w-3 h-3" /> 
              <span>Offline</span>
            </span>
          )}
        </div>

        <div className="h-4 w-px bg-[var(--color-rule)] my-auto" aria-hidden="true" />

        {/* Saved Drawings Library */}
        <button
          onClick={onOpenDrawings}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hallmark-btn-subtle font-medium text-xs"
          title="Open Drawings Library"
          aria-label="Drawings Library"
        >
          <FolderKanban className="w-3.5 h-3.5" strokeWidth={1.8} />
          <span className="hidden md:inline">Library</span>
        </button>

        {/* Google Drive Status & Modal Trigger */}
        <button
          onClick={onOpenGoogleDrive}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hallmark-btn-subtle font-medium text-xs relative"
          title="Google Drive Storage and Sync"
          aria-label="Google Drive Storage"
        >
          <Cloud className="w-3.5 h-3.5" strokeWidth={1.8} />
          <span className="hidden lg:inline">Drive</span>
          {isDriveConnected ? (
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-success)]" title="Connected to Google Drive" />
          ) : (
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-muted)]" title="Google Drive Not Connected" />
          )}
        </button>

        {/* Export Drawing */}
        <button
          onClick={onOpenExport}
          className="flex items-center gap-1.5 px-3 py-1.5 hallmark-btn-primary rounded-xl text-xs font-semibold shadow-xs"
          title="Export Image or JSON"
          aria-label="Export Whiteboard"
        >
          <Share2 className="w-3.5 h-3.5" strokeWidth={2} />
          <span>Export</span>
        </button>

        {/* User Account / Google Sign-In */}
        <button
          onClick={onOpenAuth}
          className="flex items-center gap-1.5 p-1 pr-2 rounded-xl hallmark-btn-subtle border border-[var(--color-rule)]"
          title={user?.email ? `Signed in as ${user.displayName || user.email}` : 'Sign in with Google'}
          aria-label="Account Settings"
        >
          {user?.photoURL ? (
            <img src={user.photoURL} alt="" className="w-5 h-5 rounded-full object-cover" />
          ) : (
            <div className="w-5 h-5 rounded-full bg-[var(--color-paper-2)] text-[var(--color-ink)] flex items-center justify-center font-semibold text-[10px]">
              {user?.displayName ? user.displayName[0].toUpperCase() : <UserIcon className="w-3 h-3" />}
            </div>
          )}
          <span className="font-medium text-[11px] text-[var(--color-ink)] hidden sm:inline max-w-[80px] truncate">
            {user && !user.isAnonymous ? (user.displayName?.split(' ')[0] || 'Account') : 'Sign in'}
          </span>
        </button>
      </div>
    </div>
  );
};
