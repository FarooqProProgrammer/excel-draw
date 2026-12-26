import type { Drawing, DrawingStore } from './types';

/** `unsynced` means the returned copy is the browser backup of an edit that never reached the store. */
export async function loadDrawing(
  id: string,
  store: DrawingStore,
  backup?: DrawingStore,
): Promise<{ drawing: Drawing; unsynced: boolean } | null> {
  const copy = (await backup?.get(id)) ?? null;
  let saved: Drawing | null;
  try {
    saved = await store.get(id);
  } catch (error) {
    if (copy) return { drawing: copy, unsynced: true };
    throw error;
  }
  if (copy && (!saved || copy.updatedAt > saved.updatedAt)) return { drawing: copy, unsynced: true };
  return saved ? { drawing: saved, unsynced: false } : null;
}
