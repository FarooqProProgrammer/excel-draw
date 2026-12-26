import type Konva from 'konva';

/** PNG data URL of the drawn content, at most 320px on its long side. */
export function makeThumbnail(stage: Konva.Stage): string | null {
  const layer = stage.getLayers()[0];
  const box = layer?.getClientRect({ skipShadow: true });
  if (!box || box.width < 1 || box.height < 1) return null;
  return stage.toDataURL({ ...box, pixelRatio: Math.min(1, 320 / Math.max(box.width, box.height)) });
}
