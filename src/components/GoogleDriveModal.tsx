/* Hallmark · component: google-drive-modal · genre: modern-minimal · theme: Coral-Soft
 * states: default · hover · focus · active · disabled · loading · success
 * contrast: pass (48)
 */
import React, { useState, useEffect } from 'react';
import { 
  X, 
  Cloud, 
  Upload, 
  Download, 
  FileText, 
  CheckCircle2,
  Trash2,
  Loader2
} from 'lucide-react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth, googleProvider } from '../config/firebase';
import { 
  uploadDrawingToGoogleDrive, 
  listGoogleDriveDrawings, 
  loadDrawingFromGoogleDrive, 
  deleteDrawingFromGoogleDrive,
  setGoogleDriveToken,
  isGoogleDriveConnected 
} from '../services/googleDriveService';
import type { ExcalidrawFileData, DrawingMetadata } from '../types/drawing';

interface GoogleDriveModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentDrawing: ExcalidrawFileData;
  onLoadDrawing: (data: ExcalidrawFileData) => void;
}

export const GoogleDriveModal: React.FC<GoogleDriveModalProps> = ({
  isOpen,
  onClose,
  currentDrawing,
  onLoadDrawing,
}) => {
  const [driveFiles, setDriveFiles] = useState<DrawingMetadata[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const isConnected = isGoogleDriveConnected();

  const fetchFiles = async () => {
    if (!isGoogleDriveConnected()) return;
    setLoading(true);
    setStatusMsg(null);
    try {
      const files = await listGoogleDriveDrawings();
      setDriveFiles(files);
    } catch (err: any) {
      console.warn('Google Drive list error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && isConnected) {
      fetchFiles();
    }
  }, [isOpen, isConnected]);

  if (!isOpen) return null;

  const handleConnect = async () => {
    setLoading(true);
    setStatusMsg(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setGoogleDriveToken(credential.accessToken);
        setStatusMsg({ type: 'success', text: 'Connected to Google Drive.' });
        await fetchFiles();
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Google authorization failed.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToDrive = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      if (!isGoogleDriveConnected()) {
        await handleConnect();
      }
      const res = await uploadDrawingToGoogleDrive(currentDrawing);
      if (res) {
        setStatusMsg({
          type: 'success',
          text: `Saved "${currentDrawing.title || 'Untitled'}" to Google Drive.`,
        });
        await fetchFiles();
      } else {
        setStatusMsg({ type: 'error', text: 'Google Drive upload did not return a response.' });
      }
    } catch (err: any) {
      console.error('Google Drive save error:', err);
      setStatusMsg({ type: 'error', text: err.message || 'Failed to save drawing to Google Drive.' });
    } finally {
      setSaving(false);
    }
  };

  const handleLoadFile = async (fileId: string) => {
    setLoading(true);
    setStatusMsg(null);
    try {
      const data = await loadDrawingFromGoogleDrive(fileId);
      if (data) {
        onLoadDrawing(data);
        setStatusMsg({ type: 'success', text: 'Drawing loaded from Google Drive.' });
        onClose();
      } else {
        setStatusMsg({ type: 'error', text: 'Failed to read drawing file.' });
      }
    } catch (err: any) {
      console.error('Google Drive load error:', err);
      setStatusMsg({ type: 'error', text: err.message || 'Failed to download drawing from Drive.' });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    try {
      await deleteDrawingFromGoogleDrive(fileId);
      await fetchFiles();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to delete file from Drive.' });
    }
  };

  return (
    <div 
      role="dialog"
      aria-modal="true"
      aria-labelledby="drive-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--color-ink)]/30 backdrop-blur-xs select-none"
    >
      <div className="w-full max-w-lg bg-[var(--color-card)] rounded-2xl shadow-popover border border-[var(--color-rule)] overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-rule)]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[var(--color-paper-2)] text-[var(--color-ink)]">
              <Cloud className="w-4 h-4" strokeWidth={2} />
            </div>
            <div>
              <h3 id="drive-modal-title" className="font-semibold text-[var(--color-ink)] text-sm tracking-tight">
                Google Drive Storage
              </h3>
              <p className="text-[11px] text-[var(--color-muted)]">Save and sync sketches directly to your Drive</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hallmark-btn-subtle"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          {statusMsg && (
            <div
              className={`p-2.5 rounded-xl text-xs font-medium flex items-center gap-2 ${
                statusMsg.type === 'success'
                  ? 'bg-[var(--color-success-bg)] text-[var(--color-success)]'
                  : 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]'
              }`}
            >
              {statusMsg.type === 'success' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              <span>{statusMsg.text}</span>
            </div>
          )}

          {/* Connection status card */}
          <div className="p-3.5 bg-[var(--color-paper-2)] rounded-xl border border-[var(--color-rule)] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[var(--color-card)] border border-[var(--color-rule)] flex items-center justify-center font-bold text-xs text-[var(--color-ink)]">
                GD
              </div>
              <div>
                <div className="font-semibold text-xs text-[var(--color-ink)]">
                  {isConnected ? 'Google Drive Connected' : 'Google Drive Disconnected'}
                </div>
                <div className="text-[11px] text-[var(--color-muted)]">
                  {isConnected ? 'Whiteboards sync to Google Drive folder' : 'Sign in with Google to grant Drive storage consent'}
                </div>
              </div>
            </div>

            {!isConnected ? (
              <button
                onClick={handleConnect}
                disabled={loading}
                className="px-3 py-1.5 hallmark-btn-primary rounded-xl text-xs font-semibold shadow-xs"
              >
                Connect
              </button>
            ) : (
              <span className="flex items-center gap-1 text-[11px] text-[var(--color-success)] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Active
              </span>
            )}
          </div>

          {/* Upload current sketch */}
          <div className="p-3.5 rounded-xl border border-[var(--color-rule)] bg-[var(--color-card)] flex items-center justify-between gap-3">
            <div>
              <h4 className="font-semibold text-xs text-[var(--color-ink)] mb-0.5">
                Save Current Canvas
              </h4>
              <p className="text-[11px] text-[var(--color-muted)]">
                Backup "<span className="font-medium text-[var(--color-ink)]">{currentDrawing.title || 'Untitled'}</span>" to Drive.
              </p>
            </div>
            <button
              onClick={handleSaveToDrive}
              disabled={saving}
              className="flex items-center gap-1.5 px-3 py-1.5 hallmark-btn-primary rounded-xl text-xs font-semibold shadow-xs shrink-0 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>Save Now</span>
            </button>
          </div>

          {/* Drive files list */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold text-xs text-[var(--color-ink)]">Sketches in Google Drive</h4>
              {isConnected && (
                <button
                  onClick={fetchFiles}
                  disabled={loading}
                  className="text-[11px] text-[var(--color-accent)] font-medium hover:underline flex items-center gap-1"
                >
                  {loading && <Loader2 className="w-3 h-3 animate-spin" />}
                  Refresh
                </button>
              )}
            </div>

            {loading ? (
              <div className="py-8 text-center text-[var(--color-muted)] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[var(--color-accent)]" />
                <span>Reading Google Drive…</span>
              </div>
            ) : !isConnected ? (
              <div className="p-5 text-center border border-dashed border-[var(--color-rule)] rounded-xl text-[var(--color-muted)]">
                Sign in with Google above to view and open sketches stored in your Google Drive.
              </div>
            ) : driveFiles.length === 0 ? (
              <div className="p-5 text-center border border-dashed border-[var(--color-rule)] rounded-xl text-[var(--color-muted)]">
                No sketches found in your Drive folder yet. Click "Save Now" to create your first backup.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {driveFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between p-2.5 bg-[var(--color-card)] rounded-xl border border-[var(--color-rule)] hover:bg-[var(--color-paper-2)] transition"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <FileText className="w-4 h-4 text-[var(--color-neutral)] shrink-0" />
                      <span className="font-medium text-[var(--color-ink)] truncate text-xs">
                        {file.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleLoadFile(file.id)}
                        className="flex items-center gap-1 px-2.5 py-1 bg-[var(--color-paper-2)] hover:bg-[var(--color-rule-subtle)] text-[var(--color-ink)] font-semibold rounded-lg transition"
                      >
                        <Download className="w-3 h-3" /> Load
                      </button>
                      <button
                        onClick={() => handleDeleteFile(file.id)}
                        className="p-1 rounded-lg hover:bg-[var(--color-danger-bg)] text-[var(--color-muted)] hover:text-[var(--color-danger)] transition"
                        title="Delete from Drive"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
