import type { Drawing } from './types';

export function newDrawing(from?: Partial<Drawing>): Drawing {
  const now = Date.now();
  return {
    title: 'Untitled Sketch',
    elements: [],
    thumbnail: null,
    ...from,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };
}
