/* Hallmark · component: bottom-controls · genre: modern-minimal · theme: Coral-Soft
 * states: default · hover · focus · active · disabled
 * contrast: pass (48)
 */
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
    <aside 
      aria-label="Viewport Controls" 
      className="flex items-center gap-1 p-1 rounded-2xl hallmark-dock text-xs select-none shadow-dock"
    >
      <button
        onClick={handleZoomOut}
        className="p-2 rounded-xl hallmark-btn-subtle"
        title="Zoom Out"
        aria-label="Zoom Out"
      >
        <ZoomOut className="w-3.5 h-3.5" strokeWidth={1.8} />
      </button>

      <button
        onClick={handleResetZoom}
        className="px-2 py-1 font-mono text-[11px] font-medium text-[var(--color-ink)] hover:bg-[var(--color-paper-2)] rounded-lg transition min-w-[46px] text-center"
        title="Click to reset zoom to 100%"
      >
        {zoomPercent}%
      </button>

      <button
        onClick={handleZoomIn}
        className="p-2 rounded-xl hallmark-btn-subtle"
        title="Zoom In"
        aria-label="Zoom In"
      >
        <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.8} />
      </button>

      <div className="h-4 w-px bg-[var(--color-rule)] my-auto mx-0.5" aria-hidden="true" />

      <button
        onClick={handleResetZoom}
        className="p-2 rounded-xl hallmark-btn-subtle"
        title="Reset Canvas Position"
        aria-label="Reset Canvas View"
      >
        <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.8} />
      </button>
    </aside>
  );
};
