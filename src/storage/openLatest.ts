import { newDrawing } from './newDrawing';
import type { Drawing, DrawingStore } from './types';

const pending = new WeakMap<DrawingStore, Promise<Drawing>>();

/** The newest drawing, creating one if there is none. Concurrent calls share the work. */
export function openLatest(store: DrawingStore): Promise<Drawing> {
  let result = pending.get(store);
  if (!result) {
    result = (async () => {
      const [latest] = await store.list();
      if (latest) return latest;
      const created = newDrawing();
      await store.save(created);
      return created;
    })().finally(() => pending.delete(store));
    pending.set(store, result);
  }
  return result;
}
