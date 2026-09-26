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

const STROKE_COLORS = [
  '#1e293b', // Slate 800
  '#64748b', // Slate 500
  '#9333ea', // Purple 600
  '#2563eb', // Blue 600
  '#16a34a', // Green 600
  '#ea580c', // Orange 600
  '#dc2626', // Red 600
];

const FILL_COLORS = [
  'transparent',
  '#f8fafc',
  '#f3e8ff', // Soft Purple
  '#eff6ff', // Soft Blue
  '#f0fdf4', // Soft Green
  '#fff7ed', // Soft Orange
  '#fef2f2', // Soft Red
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
    <aside aria-label="Properties Panel" className="fixed left-4 top-20 z-40 p-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 flex flex-col gap-3.5 text-xs w-52 animate-in fade-in slide-in-from-left-2 duration-150">
      {/* Stroke Color */}
      <div>
        <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1.5">
          Stroke Color
        </label>
        <div className="flex items-center gap-1.5 flex-wrap">
          {STROKE_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setStrokeColor(c)}
              className={`w-5 h-5 rounded-full border transition-transform ${
                strokeColor === c ? 'scale-125 ring-2 ring-purple-500 shadow-sm' : 'hover:scale-110'
              }`}
              style={{ backgroundColor: c, borderColor: '#cbd5e1' }}
              title={c}
            />
          ))}
        </div>
      </div>

      {/* Fill Color */}
      <div>
        <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1.5">
          Fill Color
        </label>
        <div className="flex items-center gap-1.5 flex-wrap">
          {FILL_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setFillColor(c)}
              className={`w-5 h-5 rounded-full border transition-transform relative ${
                fillColor === c ? 'scale-125 ring-2 ring-purple-500 shadow-sm' : 'hover:scale-110'
              }`}
              style={{
                backgroundColor: c === 'transparent' ? '#ffffff' : c,
                borderColor: '#cbd5e1',
              }}
              title={c}
            >
              {c === 'transparent' && (
                <span className="absolute inset-0 flex items-center justify-center text-[10px] text-slate-400">
                  /
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Stroke Width */}
      <div>
        <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1.5">
          Stroke Width
        </label>
        <div className="flex items-center gap-2">
          {[2, 4, 8].map((w) => (
            <button
              key={w}
              onClick={() => setStrokeWidth(w)}
              className={`flex-1 py-1 rounded-lg border text-center font-bold transition ${
                strokeWidth === w
                  ? 'bg-purple-50 border-purple-500 text-purple-600 dark:bg-purple-950/60 dark:text-purple-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center justify-center h-4">
                <div
                  className="bg-current rounded-full"
                  style={{ width: '20px', height: `${w}px` }}
                />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Element Actions if selected */}
      {selectedElement && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <button
            onClick={onDuplicateSelected}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition font-medium"
            title="Duplicate (Ctrl+D)"
          >
            <Copy className="w-3.5 h-3.5 text-purple-600" /> Duplicate
          </button>
          <button
            onClick={onDeleteSelected}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 transition font-medium"
            title="Delete (Backspace/Delete)"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
      )}
    </aside>
  );
};
