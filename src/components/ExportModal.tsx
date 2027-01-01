import { useRef, useState } from 'react';
import type Konva from 'konva';
import { FileJson, FolderOpen, Image as ImageIcon } from 'lucide-react';
import { exportPng as renderPng, type ExportArea } from '../lib/exportImage';
import type { Drawing } from '../storage/types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  stageRef: React.RefObject<Konva.Stage | null>;
  currentDrawing: Drawing;
  selectedIds: string[];
  onOpenFiles: (files: File[]) => void;
}

export function ExportModal({ isOpen, onClose, stageRef, currentDrawing, selectedIds, onOpenFiles }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [scale, setScale] = useState(2);
  const [chosen, setArea] = useState<ExportArea>('board');
  const area = chosen === 'selection' && !selectedIds.length ? 'board' : chosen;
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  function download(href: string, extension: string) {
    const link = document.createElement('a');
    link.download = `${currentDrawing.title || 'sketch'}.${extension}`;
    link.href = href;
    link.click();
  }

  function downloadPng() {
    const stage = stageRef.current;
    if (!stage) return;
    try {
      const png = renderPng(stage, { area, scale, selectedIds, elementIds: currentDrawing.elements.map((el) => el.id) });
      if (!png) return setStatus({ ok: false, message: 'There is nothing to export yet.' });
      // A canvas the browser cannot make comes back as an empty data URL.
      if (!png.url.startsWith('data:image/png')) throw new Error('Empty image');
      download(png.url, 'png');
      setStatus({ ok: true, message: png.capped ? 'Downloaded the PNG image, reduced to the largest size the browser can make.' : 'Downloaded the PNG image.' });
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
        <DialogTitle>Export or open</DialogTitle>
        <DialogDescription>PNG saves a picture of the area you choose. JSON saves every shape.</DialogDescription>
        {status && (
          <p role="status" className={`p-2.5 rounded-lg font-medium ${status.ok ? 'bg-[var(--color-success-bg)] text-[var(--color-success)]' : 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]'}`}>
            {status.message}
          </p>
        )}
        <fieldset>
          <legend className="font-semibold mb-2">PNG area</legend>
          <div className="grid grid-cols-3 gap-2">
            {([['board', 'Whole board'], ['selection', 'Selection'], ['view', 'On screen']] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={area === value} disabled={value === 'selection' && !selectedIds.length} onClick={() => setArea(value)} className={`btn btn-sm ${area === value ? 'btn-primary' : 'btn-secondary'}`}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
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
          <button type="button" className="btn btn-primary" onClick={downloadPng}><ImageIcon className="w-4 h-4" /> Download PNG</button>
          <button type="button" className="btn btn-secondary" onClick={exportJson}><FileJson className="w-4 h-4" /> Download JSON</button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          className="hidden"
          aria-hidden="true"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = '';
            if (!files.length) return;
            setStatus(null);
            onClose();
            onOpenFiles(files);
          }}
        />
        <div className="border-t border-[var(--color-rule)] pt-3">
          <button type="button" className="btn btn-secondary w-full" onClick={() => fileInput.current?.click()}>
            <FolderOpen className="w-4 h-4" /> Open a JSON file
          </button>
          <p className="mt-1.5 text-xs text-[var(--color-neutral)]">Adds its shapes to this board. Nothing is replaced.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
