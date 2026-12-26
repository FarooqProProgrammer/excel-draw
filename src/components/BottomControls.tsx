import { useState } from 'react';
import { Keyboard, Magnet, Maximize2, Redo2, Undo2, ZoomIn, ZoomOut } from 'lucide-react';
import type { CanvasViewport } from '../types/canvas';
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';

interface Props {
  viewport: CanvasViewport;
  setViewport: (vp: CanvasViewport | ((prev: CanvasViewport) => CanvasViewport)) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onFit: () => void;
  snap: boolean;
  onToggleSnap: () => void;
}

const SHORTCUTS = [
  ['Select', 'V'], ['Pan', 'H'], ['Frame', 'F'], ['Find', 'Ctrl F'], ['Rectangle', 'R'], ['Diamond', 'D'], ['Circle', 'C'],
  ['Triangle', 'Y'], ['Star', 'S'], ['Hexagon', 'X'], ['Parallelogram', 'G'], ['Laser pointer', 'K'], ['Arrow', 'A'], ['Line', 'L'], ['Pencil', 'P'],
  ['Highlighter', 'B'], ['Sticky note', 'N'], ['Text', 'T'], ['Image', 'I'], ['Eraser', 'E'],
  ['Undo', 'Ctrl Z'], ['Redo', 'Ctrl Y'], ['Select all', 'Ctrl A'], ['Duplicate', 'Ctrl D'],
  ['Group', 'Ctrl G'], ['Ungroup', 'Ctrl Shift G'], ['Delete', 'Delete'],
  ['Copy', 'Ctrl C'], ['Paste', 'Ctrl V'], ['To front', 'Ctrl ]'], ['To back', 'Ctrl ['], ['Lock', 'Ctrl Shift L'], ['Nudge', 'Arrow keys'],
];

export function BottomControls({ viewport, setViewport, canUndo, canRedo, onUndo, onRedo, onFit, snap, onToggleSnap }: Props) {
  const [help, setHelp] = useState(false);
  const zoom = (factor: number) =>
    setViewport((prev) => ({ ...prev, scale: Math.min(Math.max(prev.scale * factor, 0.1), 5) }));

  return (
    <div className="flex items-center gap-2 select-none">
      <div className="dock flex items-center p-1 rounded-xl">
        <button type="button" className="icon-btn" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)" aria-label="Undo"><Undo2 className="w-4 h-4" /></button>
        <button type="button" className="icon-btn" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Y)" aria-label="Redo"><Redo2 className="w-4 h-4" /></button>
      </div>
      <div className="dock flex items-center p-1 rounded-xl">
        <button type="button" className="icon-btn" onClick={() => zoom(1 / 1.2)} title="Zoom out" aria-label="Zoom out"><ZoomOut className="w-4 h-4" /></button>
        <button type="button" className="icon-btn !w-14 text-xs font-semibold tabular-nums" onClick={() => setViewport((prev) => ({ ...prev, scale: 1 }))} title="Reset zoom to 100%">
          {Math.round(viewport.scale * 100)}%
        </button>
        <button type="button" className="icon-btn" onClick={() => zoom(1.2)} title="Zoom in" aria-label="Zoom in"><ZoomIn className="w-4 h-4" /></button>
        <button type="button" className="icon-btn" onClick={onFit} title="Fit drawing on screen" aria-label="Fit drawing on screen"><Maximize2 className="w-4 h-4" /></button>
      </div>
      <div className="dock flex p-1 rounded-xl">
        <button type="button" className="icon-btn" onClick={onToggleSnap} aria-pressed={snap} title="Snap to grid" aria-label="Snap to grid"><Magnet className="w-4 h-4" /></button>
        <button type="button" className="icon-btn max-sm:!hidden" onClick={() => setHelp(true)} title="Keyboard shortcuts" aria-label="Keyboard shortcuts"><Keyboard className="w-4 h-4" /></button>
      </div>

      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent className="p-5 sm:max-w-lg">
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <dl className="grid grid-cols-2 gap-x-8 max-h-[60vh] overflow-y-auto">
            {SHORTCUTS.map(([name, keys]) => (
              <div key={name} className="flex items-center justify-between gap-3 py-1.5">
                <dt>{name}</dt>
                <dd><kbd className="rounded-md border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-1.5 py-0.5 font-mono text-xs">{keys}</kbd></dd>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>
    </div>
  );
}
