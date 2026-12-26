import { useState } from 'react';
import type Konva from 'konva';
import { FileJson, Image as ImageIcon } from 'lucide-react';
import type { Drawing } from '../storage/types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  stageRef: React.RefObject<Konva.Stage | null>;
  currentDrawing: Drawing;
}

export function ExportModal({ isOpen, onClose, stageRef, currentDrawing }: Props) {
  const [scale, setScale] = useState(2);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  function download(href: string, extension: string) {
    const link = document.createElement('a');
    link.download = `${currentDrawing.title || 'sketch'}.${extension}`;
    link.href = href;
    link.click();
  }

  function exportPng() {
    const stage = stageRef.current;
    if (!stage) return;
    try {
      download(stage.toDataURL({ pixelRatio: scale }), 'png');
      setStatus({ ok: true, message: 'Downloaded the PNG image.' });
    } catch (e) {
      console.error('Export error:', e);
      setStatus({ ok: false, message: 'Could not make the PNG image.' });
    }
  }

  function exportJson() {
    try {
      const url = URL.createObjectURL(new Blob([JSON.stringify(currentDrawing, null, 2)], { type: 'application/json' }));
      download(url, 'json');
      URL.revokeObjectURL(url);
      setStatus({ ok: true, message: 'Downloaded the JSON file.' });
    } catch (e) {
      console.error('Export JSON error:', e);
      setStatus({ ok: false, message: 'Could not make the JSON file.' });
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && (setStatus(null), onClose())}>
      <DialogContent className="p-5 sm:max-w-md">
        <DialogTitle>Export drawing</DialogTitle>
        <DialogDescription>PNG saves what is on screen. JSON saves every shape.</DialogDescription>
        {status && (
          <p role="status" className={`p-2.5 rounded-lg font-medium ${status.ok ? 'bg-[var(--color-success-bg)] text-[var(--color-success)]' : 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]'}`}>
            {status.message}
          </p>
        )}
        <fieldset>
          <legend className="font-semibold mb-2">PNG size</legend>
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map((s) => (
              <button key={s} type="button" aria-pressed={scale === s} onClick={() => setScale(s)} className={`btn btn-sm ${scale === s ? 'btn-primary' : 'btn-secondary'}`}>
                {s}x
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-primary" onClick={exportPng}><ImageIcon className="w-4 h-4" /> Download PNG</button>
          <button type="button" className="btn btn-secondary" onClick={exportJson}><FileJson className="w-4 h-4" /> Download JSON</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
