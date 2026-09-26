import React from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import type { CanvasViewport } from '../types/canvas';

interface BottomControlsProps {
  viewport: CanvasViewport;
  setViewport: (vp: CanvasViewport | ((prev: CanvasViewport) => CanvasViewport)) => void;
}

export const BottomControls: React.FC<BottomControlsProps> = ({
  viewport,
  setViewport,
}) => {
  const handleZoomIn = () => {
    setViewport((prev) => ({
      ...prev,
      scale: Math.min(prev.scale * 1.2, 5),
    }));
  };

  const handleZoomOut = () => {
    setViewport((prev) => ({
      ...prev,
      scale: Math.max(prev.scale / 1.2, 0.1),
    }));
  };

  const handleResetZoom = () => {
    setViewport({
      x: 0,
      y: 0,
      scale: 1,
    });
  };

  const zoomPercent = Math.round(viewport.scale * 100);

  return (
    <div className="fixed bottom-6 right-6 z-40 flex items-center gap-1.5 p-1 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 text-xs">
      <button
        onClick={handleZoomOut}
        className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition"
        title="Zoom Out"
      >
        <ZoomOut className="w-4 h-4" />
      </button>

      <button
        onClick={handleResetZoom}
        className="px-2 py-1 font-mono font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition min-w-[50px] text-center"
        title="Reset Zoom to 100%"
      >
        {zoomPercent}%
      </button>

      <button
        onClick={handleZoomIn}
        className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition"
        title="Zoom In"
      >
        <ZoomIn className="w-4 h-4" />
      </button>

      <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 my-auto" />

      <button
        onClick={handleResetZoom}
        className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition"
        title="Fit / Reset View"
      >
        <Maximize2 className="w-4 h-4" />
      </button>
    </div>
  );
};
