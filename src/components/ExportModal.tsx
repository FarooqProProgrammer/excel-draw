/* Hallmark · component: export-modal · genre: modern-minimal · theme: Coral-Soft
 * states: default · hover · focus · active · disabled · loading · success
 * contrast: pass (48)
 */
import React, { useState } from 'react';
import { 
  X, 
  Share2, 
  Copy, 
  Check, 
  Image as ImageIcon, 
  CloudUpload,
  FileJson,
  Loader2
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
  const [statusText, setStatusText] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  if (!isOpen) return null;

  const handleExportPNG = () => {
    const stage = stageRef.current;
    if (!stage) return;

    try {
      const dataUrl = stage.toDataURL({ pixelRatio: exportScale });
      const link = document.createElement('a');
      link.download = `${currentDrawing.title || 'sketch'}.png`;
      link.href = dataUrl;
      link.click();
      setStatusText({ type: 'success', message: 'Downloaded PNG image.' });
    } catch (e) {
      console.error('Export error:', e);
      setStatusText({ type: 'error', message: 'Failed to generate PNG image.' });
    }
  };

  const handleExportJSON = () => {
    try {
      const dataStr = JSON.stringify(currentDrawing, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `${currentDrawing.title || 'sketch'}.json`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
      setStatusText({ type: 'success', message: 'Downloaded canvas JSON file.' });
    } catch (e) {
      console.error('Export JSON error:', e);
      setStatusText({ type: 'error', message: 'Failed to export JSON file.' });
    }
  };

  const handleSaveToDrive = async () => {
    setSavingToDrive(true);
    setStatusText(null);
    try {
      await saveDrawingToGoogleDrive(currentDrawing);
      setStatusText({ type: 'success', message: 'Saved to your Google Drive.' });
    } catch (err: any) {
      setStatusText({ type: 'error', message: err.message || 'Google Drive backup failed.' });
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
    <div 
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--color-ink)]/30 backdrop-blur-xs select-none"
    >
      <div className="w-full max-w-md bg-[var(--color-card)] rounded-2xl shadow-popover border border-[var(--color-rule)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-rule)]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[var(--color-paper-2)] text-[var(--color-ink)]">
              <Share2 className="w-4 h-4" strokeWidth={2} />
            </div>
            <div>
              <h3 id="export-modal-title" className="font-semibold text-[var(--color-ink)] text-sm tracking-tight">
                Export Whiteboard
              </h3>
              <p className="text-[11px] text-[var(--color-muted)]">Download an image or backup to cloud</p>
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

        {/* Content */}
        <div className="p-5 space-y-4 text-xs">
          {statusText && (
            <div 
              className={`p-2.5 rounded-xl text-xs font-medium ${
                statusText.type === 'success' 
                  ? 'bg-[var(--color-success-bg)] text-[var(--color-success)]' 
                  : 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]'
              }`}
            >
              {statusText.message}
            </div>
          )}

          {/* Scale Setting */}
          <div>
            <label className="text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-wider block mb-2">
              Resolution Scale
            </label>
            <div className="flex items-center gap-1.5">
              {[
                { scale: 1, label: '1x', sub: 'Standard' },
                { scale: 2, label: '2x', sub: 'Crisp HD' },
                { scale: 3, label: '3x', sub: 'Ultra HD' },
              ].map(({ scale, label, sub }) => (
                <button
                  key={scale}
                  onClick={() => setExportScale(scale)}
                  className={`flex-1 py-1.5 px-2 rounded-xl border text-center transition ${
                    exportScale === scale
                      ? 'bg-[var(--color-accent-subtle)] border-[var(--color-accent)] text-[var(--color-accent)] font-semibold'
                      : 'border-[var(--color-rule)] text-[var(--color-neutral)] hover:bg-[var(--color-paper-2)]'
                  }`}
                >
                  <span className="font-semibold text-xs block">{label}</span>
                  <span className="text-[10px] opacity-70 block">{sub}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Download Options */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              onClick={handleExportPNG}
              className="flex items-center gap-2.5 p-3 rounded-xl border border-[var(--color-rule)] bg-[var(--color-card)] hover:bg-[var(--color-paper-2)] text-left transition group"
            >
              <div className="p-2 rounded-lg bg-[var(--color-paper-2)] text-[var(--color-ink)] group-hover:bg-[var(--color-card)] transition">
                <ImageIcon className="w-4 h-4" strokeWidth={1.8} />
              </div>
              <div>
                <span className="font-semibold text-xs text-[var(--color-ink)] block">PNG Image</span>
                <span className="text-[10px] text-[var(--color-muted)]">Raster image</span>
              </div>
            </button>

            <button
              onClick={handleExportJSON}
              className="flex items-center gap-2.5 p-3 rounded-xl border border-[var(--color-rule)] bg-[var(--color-card)] hover:bg-[var(--color-paper-2)] text-left transition group"
            >
              <div className="p-2 rounded-lg bg-[var(--color-paper-2)] text-[var(--color-ink)] group-hover:bg-[var(--color-card)] transition">
                <FileJson className="w-4 h-4" strokeWidth={1.8} />
              </div>
              <div>
                <span className="font-semibold text-xs text-[var(--color-ink)] block">JSON File</span>
                <span className="text-[10px] text-[var(--color-muted)]">Vector schema</span>
              </div>
            </button>
          </div>

          {/* Cloud Actions */}
          <div className="pt-2 space-y-2">
            <button
              onClick={handleSaveToDrive}
              disabled={savingToDrive}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 hallmark-btn-primary rounded-xl text-xs font-semibold shadow-xs disabled:opacity-50"
            >
              {savingToDrive ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudUpload className="w-3.5 h-3.5" />}
              <span>{savingToDrive ? 'Uploading to Drive…' : 'Save Copy to Google Drive'}</span>
            </button>

            <button
              onClick={handleCopyLink}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] hover:bg-[var(--color-rule-subtle)] text-[var(--color-ink)] font-medium text-xs transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[var(--color-success)]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Link Copied to Clipboard' : 'Copy Share Link'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
