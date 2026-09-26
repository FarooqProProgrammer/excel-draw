import React, { useState } from 'react';
import { 
  X, 
  Share2, 
  Copy, 
  Check, 
  Image as ImageIcon, 
  CloudUpload,
  FileJson
} from 'lucide-react';
import { saveDrawingToGoogleDrive } from '../services/googleDriveService';
import type { ExcalidrawFileData } from '../types/drawing';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  stageRef: React.RefObject<any>;
  currentDrawing: ExcalidrawFileData;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  stageRef,
  currentDrawing,
}) => {
  const [exportScale, setExportScale] = useState<number>(2);
  const [copied, setCopied] = useState<boolean>(false);
  const [savingToDrive, setSavingToDrive] = useState<boolean>(false);
  const [statusText, setStatusText] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleExportPNG = () => {
    const stage = stageRef.current;
    if (!stage) return;

    try {
      const dataUrl = stage.toDataURL({ pixelRatio: exportScale });
      const link = document.createElement('a');
      link.download = `${currentDrawing.title || 'drawing'}.png`;
      link.href = dataUrl;
      link.click();
    } catch (e) {
      console.error('Export error:', e);
      setStatusText('Failed to export PNG');
    }
  };

  const handleExportJSON = () => {
    try {
      const dataStr = JSON.stringify(currentDrawing, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `${currentDrawing.title || 'drawing'}.json`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Export JSON error:', e);
    }
  };

  const handleSaveToDrive = async () => {
    setSavingToDrive(true);
    setStatusText(null);
    try {
      await saveDrawingToGoogleDrive(currentDrawing);
      setStatusText('Successfully saved to Google Drive!');
    } catch (err: any) {
      setStatusText(err.message || 'Failed to save to Google Drive');
    } finally {
      setSavingToDrive(false);
    }
  };

  const handleCopyLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden relative">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">Export Whiteboard</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Download image or save to cloud</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {statusText && (
            <div className="p-3 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-semibold">
              {statusText}
            </div>
          )}

          {/* Scale Setting */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-2">
              Resolution Scale
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3].map((scale) => (
                <button
                  key={scale}
                  onClick={() => setExportScale(scale)}
                  className={`flex-1 py-1.5 rounded-xl font-bold text-xs border transition ${
                    exportScale === scale
                      ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {scale}x ({scale === 1 ? 'Standard' : scale === 2 ? 'High Res' : 'Ultra HD'})
                </button>
              ))}
            </div>
          </div>

          {/* Export Actions */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={handleExportPNG}
              className="flex items-center gap-3 p-3.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700 rounded-2xl text-left transition group shadow-sm"
            >
              <div className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-slate-900 dark:text-slate-100 text-xs block">PNG Image</span>
                <span className="text-[10px] text-slate-400">Download picture</span>
              </div>
            </button>

            <button
              onClick={handleExportJSON}
              className="flex items-center gap-3 p-3.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700 rounded-2xl text-left transition group shadow-sm"
            >
              <div className="p-2 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600">
                <FileJson className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-slate-900 dark:text-slate-100 text-xs block">JSON File</span>
                <span className="text-[10px] text-slate-400">Raw canvas data</span>
              </div>
            </button>
          </div>

          {/* Google Drive Direct Backup */}
          <button
            onClick={handleSaveToDrive}
            disabled={savingToDrive}
            className="w-full flex items-center justify-center gap-2.5 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-2xl transition shadow-md"
          >
            <CloudUpload className="w-4 h-4" />
            {savingToDrive ? 'Saving to Google Drive...' : 'Backup Directly to Google Drive'}
          </button>

          {/* Share Link */}
          <button
            onClick={handleCopyLink}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs rounded-xl transition"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Link Copied to Clipboard!' : 'Copy Drawing Share Link'}
          </button>
        </div>
      </div>
    </div>
  );
};
