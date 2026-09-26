import React, { useState, useEffect } from 'react';
import { 
  X, 
  Cloud, 
  Upload, 
  Download, 
  RefreshCw, 
  FileText, 
  CheckCircle2,
  Trash2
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
        setStatusMsg({ type: 'success', text: 'Connected to Google Drive!' });
        await fetchFiles();
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Google authorization failed' });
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
          text: `Saved "${currentDrawing.title || 'Untitled'}" to Google Drive!`,
        });
        await fetchFiles();
      } else {
        setStatusMsg({ type: 'error', text: 'Google Drive upload did not return a response.' });
      }
    } catch (err: any) {
      console.error('Google Drive save error:', err);
      setStatusMsg({ type: 'error', text: err.message || 'Failed to save drawing to Google Drive' });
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
        setStatusMsg({ type: 'success', text: 'Drawing loaded from Google Drive!' });
        onClose();
      } else {
        setStatusMsg({ type: 'error', text: 'Failed to read drawing file' });
      }
    } catch (err: any) {
      console.error('Google Drive load error:', err);
      setStatusMsg({ type: 'error', text: err.message || 'Failed to download drawing from Drive' });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    try {
      await deleteDrawingFromGoogleDrive(fileId);
      await fetchFiles();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to delete file' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-2xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Cloud className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">Google Drive Storage</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Save and import whiteboards directly in your Drive</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
          {statusMsg && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                statusMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
              }`}
            >
              {statusMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : null}
              {statusMsg.text}
            </div>
          )}

          {/* Account connection status */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                G
              </div>
              <div>
                <div className="font-bold text-slate-800 dark:text-slate-200">
                  {isConnected ? 'Google Drive Connected' : 'Google Drive Disconnected'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {isConnected ? 'Syncing whiteboards directly to Google Drive' : 'Log in with Google to grant Drive consent'}
                </div>
              </div>
            </div>

            {!isConnected ? (
              <button
                onClick={handleConnect}
                disabled={loading}
                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl shadow-sm transition"
              >
                Sign In with Google
              </button>
            ) : (
              <span className="flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Connected
              </span>
            )}
          </div>

          {/* Action: Save Current Whiteboard */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-800/80 dark:to-slate-800/40 border border-blue-100 dark:border-slate-700 flex items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs mb-0.5">
                Save Current Whiteboard
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Upload "<span className="font-medium">{currentDrawing.title || 'Untitled'}</span>" directly to your Drive.
              </p>
            </div>
            <button
              onClick={handleSaveToDrive}
              disabled={saving}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl shadow-md transition shrink-0"
            >
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              Save Now
            </button>
          </div>

          {/* Drive Files List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-bold text-slate-700 dark:text-slate-300">Whiteboards in Google Drive</h4>
              {isConnected && (
                <button
                  onClick={fetchFiles}
                  disabled={loading}
                  className="text-[11px] text-blue-600 dark:text-blue-400 font-medium hover:underline flex items-center gap-1"
                >
                  <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} /> Refresh
                </button>
              )}
            </div>

            {loading ? (
              <div className="py-8 text-center text-slate-400 flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-blue-500" />
                Loading Google Drive files...
              </div>
            ) : !isConnected ? (
              <div className="p-6 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl text-slate-400">
                Sign in with Google above to view and open drawings from your Google Drive.
              </div>
            ) : driveFiles.length === 0 ? (
              <div className="p-6 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl text-slate-400">
                No whiteboards found in your Google Drive yet. Click "Save Now" to backup this drawing!
              </div>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {driveFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {file.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleLoadFile(file.id)}
                        className="flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 font-semibold rounded-lg transition"
                      >
                        <Download className="w-3 h-3" /> Load
                      </button>
                      <button
                        onClick={() => handleDeleteFile(file.id)}
                        className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                        title="Delete"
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
