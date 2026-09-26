/* Hallmark · component: properties-panel · genre: modern-minimal · theme: Coral-Soft
 * states: default · hover · focus · active · disabled
 * contrast: pass (48)
 */
import React from 'react';
import { Trash2, Copy } from 'lucide-react';
import type { CanvasElement } from '../types/canvas';

interface PropertiesPanelProps {
  selectedElement: CanvasElement | null;
  strokeColor: string;
  setStrokeColor: (color: string) => void;
  fillColor: string;
  setFillColor: (color: string) => void;
  strokeWidth: number;
  setStrokeWidth: (width: number) => void;
  opacity: number;
  setOpacity: (opacity: number) => void;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
}

const STROKE_PALETTE = [
  { name: 'Charcoal', hex: '#1c1917' },
  { name: 'Slate', hex: '#475569' },
  { name: 'Terracotta', hex: '#c2410c' },
  { name: 'Amber', hex: '#b45309' },
  { name: 'Forest', hex: '#15803d' },
  { name: 'Ocean', hex: '#0369a1' },
  { name: 'Crimson', hex: '#be123c' },
];

const FILL_PALETTE = [
  { name: 'None', hex: 'transparent' },
  { name: 'Paper White', hex: '#fcfbf9' },
  { name: 'Warm Cream', hex: '#fef3c7' },
  { name: 'Soft Sage', hex: '#ecfdf5' },
  { name: 'Soft Mist', hex: '#f1f5f9' },
  { name: 'Soft Peach', hex: '#ffedd5' },
  { name: 'Soft Rose', hex: '#ffe4e6' },
];

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  selectedElement,
  strokeColor,
  setStrokeColor,
  fillColor,
  setFillColor,
  strokeWidth,
  setStrokeWidth,
  onDeleteSelected,
  onDuplicateSelected,
}) => {
  return (
    <aside 
      aria-label="Shape Inspector" 
      className="p-3 rounded-2xl hallmark-dock flex flex-col gap-3.5 text-xs w-52 select-none shadow-dock animate-in fade-in slide-in-from-left-2 duration-150"
    >
      {/* Stroke Color */}
      <div>
        <label className="text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-wider block mb-2">
          Stroke
        </label>
        <div className="flex items-center gap-1.5 flex-wrap">
          {STROKE_PALETTE.map((c) => (
            <button
              key={c.hex}
              onClick={() => setStrokeColor(c.hex)}
              className={`w-5 h-5 rounded-full border transition-transform ${
                strokeColor === c.hex 
                  ? 'scale-115 ring-2 ring-[var(--color-focus)] shadow-xs' 
                  : 'hover:scale-110'
              }`}
              style={{ backgroundColor: c.hex, borderColor: 'var(--color-rule)' }}
              title={c.name}
              aria-label={`Stroke ${c.name}`}
            />
          ))}
        </div>
      </div>

      {/* Fill Color */}
      <div>
        <label className="text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-wider block mb-2">
          Fill
        </label>
        <div className="flex items-center gap-1.5 flex-wrap">
          {FILL_PALETTE.map((c) => (
            <button
              key={c.hex}
              onClick={() => setFillColor(c.hex)}
              className={`w-5 h-5 rounded-full border transition-transform relative ${
                fillColor === c.hex 
                  ? 'scale-115 ring-2 ring-[var(--color-focus)] shadow-xs' 
                  : 'hover:scale-110'
              }`}
              style={{
                backgroundColor: c.hex === 'transparent' ? 'transparent' : c.hex,
                borderColor: 'var(--color-rule)',
              }}
              title={c.name}
              aria-label={`Fill ${c.name}`}
            >
              {c.hex === 'transparent' && (
                <span className="absolute inset-0 flex items-center justify-center text-[10px] text-[var(--color-muted)] font-mono">
                  /
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Stroke Width */}
      <div>
        <label className="text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-wider block mb-2">
          Stroke Width
        </label>
        <div className="flex items-center gap-1.5">
          {[2, 4, 8].map((w) => (
            <button
              key={w}
              onClick={() => setStrokeWidth(w)}
              className={`flex-1 py-1.5 rounded-lg border text-center font-medium transition ${
                strokeWidth === w
                  ? 'bg-[var(--color-accent-subtle)] border-[var(--color-accent)] text-[var(--color-accent)] font-semibold'
                  : 'border-[var(--color-rule)] text-[var(--color-neutral)] hover:bg-[var(--color-paper-2)]'
              }`}
              title={`${w}px Stroke`}
            >
              <div className="flex items-center justify-center h-3">
                <div
                  className="bg-current rounded-full"
                  style={{ width: '18px', height: `${w}px` }}
                />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Actions when element is selected */}
      {selectedElement && (
        <div className="pt-2 border-t border-[var(--color-rule)] flex items-center justify-between">
          <button
            onClick={onDuplicateSelected}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg hallmark-btn-subtle font-medium text-[11px]"
            title="Duplicate Shape (Ctrl+D)"
          >
            <Copy className="w-3.5 h-3.5" strokeWidth={1.8} /> 
            <span>Duplicate</span>
          </button>
          <button
            onClick={onDeleteSelected}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] transition font-medium text-[11px]"
            title="Delete Shape (Delete / Backspace)"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} /> 
            <span>Delete</span>
          </button>
        </div>
      )}
    </aside>
  );
};
