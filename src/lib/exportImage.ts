/** PNG of the whole board, the selection or what is on screen. */
import type Konva from 'konva';

export type ExportArea = 'board' | 'selection' | 'view';

// The largest canvas that browsers, phones included, reliably produce.
const MAX_SIDE = 8192;
const MAX_PIXELS = 16_777_216;

export function pixelRatio(width: number, height: number, wanted: number) {
  const ratio = Math.min(wanted, MAX_SIDE / Math.max(width, height), Math.sqrt(MAX_PIXELS / (width * height)));
  return { ratio, capped: ratio < wanted };
}

interface Options {
  area: ExportArea;
  /** 1x means the size at 100% zoom; for `view`, the size on screen. */
  scale: number;
  elementIds: string[];
  selectedIds: string[];
}

/** Null when the chosen area holds nothing. */
export function exportPng(stage: Konva.Stage, { area, scale, elementIds, selectedIds }: Options) {
  const wanted = new Set(area === 'selection' ? selectedIds : elementIds);
  const elements = new Set(elementIds);
  // Selection handles, connector dots and the laser are never part of the picture.
  const nodes = stage.getLayers().flatMap((layer) => [...layer.getChildren()]);
  const hidden = nodes.filter((node) => node.visible() && !(elements.has(node.id()) && (area !== 'selection' || wanted.has(node.id()))));
  hidden.forEach((node) => node.visible(false));
  try {
    let box = { x: 0, y: 0, width: stage.width(), height: stage.height() };
    let zoom = 1;
    if (area !== 'view') {
      const rects = nodes.filter((node) => wanted.has(node.id())).map((node) => node.getClientRect({ skipShadow: true }));
      if (!rects.length) return null;
      zoom = stage.scaleX();
      const pad = 24 * zoom;
      const x = Math.min(...rects.map((r) => r.x)) - pad;
      const y = Math.min(...rects.map((r) => r.y)) - pad;
      box = {
        x,
        y,
        width: Math.max(...rects.map((r) => r.x + r.width)) + pad - x,
        height: Math.max(...rects.map((r) => r.y + r.height)) + pad - y,
      };
    }
    const { ratio, capped } = pixelRatio(box.width, box.height, scale / zoom);
    return { url: stage.toDataURL({ ...box, pixelRatio: ratio }), capped };
  } finally {
    hidden.forEach((node) => node.visible(true));
  }
}
