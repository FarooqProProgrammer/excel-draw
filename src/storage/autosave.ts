import type { Drawing, DrawingStore } from './types';

export type SaveStatus = 'saving' | 'saved' | 'error';

export interface Autosave {
  schedule(drawing: Drawing): void;
  flush(): Promise<void>;
}

/** Debounced saving. Pending edits are kept per drawing and writes never overlap. */
export function createAutosave(
  store: DrawingStore,
  delayMs: number,
  onStatus: (status: SaveStatus) => void,
  backup?: DrawingStore,
  prepare: (drawing: Drawing) => Drawing = (d) => d,
): Autosave {
  const pending = new Map<string, Drawing>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let queue: Promise<void> = Promise.resolve();

  async function writePending() {
    const batch = [...pending.values()];
    pending.clear();
    let failed = false;
    for (const queued of batch) {
      const drawing = prepare(queued);
      try {
        await store.save(drawing);
        await backup?.remove(drawing.id);
      } catch (error) {
        console.error('Save failed', error);
        failed = true;
        await backup?.save(drawing).catch((e) => console.error('Backup failed', e));
      }
    }
    if (batch.length && pending.size === 0) onStatus(failed ? 'error' : 'saved');
  }

  function flush() {
    clearTimeout(timer);
    queue = queue.then(writePending);
    return queue;
  }

  return {
    schedule(drawing) {
      pending.set(drawing.id, drawing);
      onStatus('saving');
      clearTimeout(timer);
      timer = setTimeout(flush, delayMs);
    },
    flush,
  };
}
