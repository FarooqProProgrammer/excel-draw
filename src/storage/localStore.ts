import type { Drawing, DrawingStore } from './types';

const INDEX = 'exceldraw_index';
const PREFIX = 'exceldraw_drawing_';
const LEGACY_PREFIX = 'drawing_';

export function createLocalStore(storage: Storage): DrawingStore {
  function readJson(key: string): unknown {
    try {
      return JSON.parse(storage.getItem(key) ?? 'null');
    } catch {
      return null;
    }
  }

  function ids(): string[] {
    const index = readJson(INDEX);
    return Array.isArray(index) ? index.map((e) => e?.id).filter((id) => typeof id === 'string') : [];
  }

  function writeIds(next: string[]) {
    storage.setItem(INDEX, JSON.stringify(next.map((id) => ({ id }))));
  }

  function read(id: string): Drawing | null {
    const raw = readJson(PREFIX + id) as Partial<Drawing> | null;
    if (!raw || !Array.isArray(raw.elements)) return null;
    return {
      id,
      title: raw.title || 'Untitled Sketch',
      elements: raw.elements,
      thumbnail: raw.thumbnail ?? null,
      createdAt: raw.createdAt ?? 0,
      updatedAt: raw.updatedAt ?? 0,
    };
  }

  function write(drawing: Drawing) {
    storage.setItem(PREFIX + drawing.id, JSON.stringify(drawing));
    const all = ids();
    if (!all.includes(drawing.id)) writeIds([...all, drawing.id]);
  }

  function drop(id: string) {
    storage.removeItem(PREFIX + id);
    writeIds(ids().filter((other) => other !== id));
  }

  /** Drawings saved by the old app used non-uuid ids, which the database rejects. */
  function migrateLegacy() {
    for (const id of ids()) {
      if (!id.startsWith(LEGACY_PREFIX)) continue;
      const old = read(id);
      if (!old) continue;
      try {
        write({ ...old, id: crypto.randomUUID() });
        drop(id);
      } catch {
        // Storage full: keep the old entry untouched.
      }
    }
  }

  return {
    async list() {
      migrateLegacy();
      return ids()
        .map(read)
        .filter((d): d is Drawing => d !== null)
        .sort((a, b) => b.updatedAt - a.updatedAt);
    },
    async get(id) {
      return read(id);
    },
    async save(drawing) {
      write(drawing);
    },
    async remove(id) {
      drop(id);
    },
  };
}

/** A view of `storage` with every key prefixed, so separate stores cannot see each other. */
export function namespaced(storage: Storage, prefix: string): Storage {
  return {
    get length() { return storage.length; },
    clear: () => storage.clear(),
    key: (i) => storage.key(i),
    getItem: (k) => storage.getItem(prefix + k),
    setItem: (k, v) => storage.setItem(prefix + k, v),
    removeItem: (k) => storage.removeItem(prefix + k),
  };
}
