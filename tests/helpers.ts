import type { Drawing, DrawingStore } from '../src/storage/types';

export function memoryStorage(seed: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(seed));
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  };
}

export function drawing(id: string, updatedAt = 1): Drawing {
  return { id, title: id, elements: [], thumbnail: null, createdAt: 1, updatedAt };
}

export function memoryStore(failIds = new Set<string>()): DrawingStore & { data: Map<string, Drawing> } {
  const data = new Map<string, Drawing>();
  return {
    data,
    list: async () => [...data.values()],
    get: async (id) => data.get(id) ?? null,
    save: async (d) => {
      if (failIds.has(d.id)) throw new Error('offline');
      data.set(d.id, d);
    },
    remove: async (id) => void data.delete(id),
  };
}
