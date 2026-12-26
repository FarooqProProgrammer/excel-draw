import { describe, expect, it } from 'vitest';
import { loadDrawing } from '../src/storage/loadDrawing';
import { createLocalStore, namespaced } from '../src/storage/localStore';
import { createSupabaseStore } from '../src/storage/supabaseStore';
import { drawing, memoryStorage, memoryStore } from './helpers';

describe('loadDrawing', () => {
  it('returns null for an unknown id', async () => {
    expect(await loadDrawing('a', memoryStore(), memoryStore())).toBeNull();
  });
  it('prefers a newer unsynced backup', async () => {
    const store = memoryStore(), backup = memoryStore();
    await store.save(drawing('a', 1));
    await backup.save(drawing('a', 2));
    expect(await loadDrawing('a', store, backup)).toMatchObject({ unsynced: true, drawing: { updatedAt: 2 } });
  });
  it('ignores an older backup', async () => {
    const store = memoryStore(), backup = memoryStore();
    await store.save(drawing('a', 3));
    await backup.save(drawing('a', 2));
    expect(await loadDrawing('a', store, backup)).toMatchObject({ unsynced: false, drawing: { updatedAt: 3 } });
  });
  it('falls back to the backup when offline, else throws', async () => {
    const offline = { ...memoryStore(), get: async () => { throw new Error('offline'); } };
    const backup = memoryStore();
    await expect(loadDrawing('a', offline, backup)).rejects.toThrow('offline');
    await backup.save(drawing('a'));
    expect(await loadDrawing('a', offline, backup)).toMatchObject({ unsynced: true });
  });
});

describe('storage boundaries', () => {
  it('keeps namespaced stores apart', async () => {
    const raw = memoryStorage();
    await createLocalStore(namespaced(raw, 'backup:u1:')).save(drawing('a'));
    expect(await createLocalStore(raw).list()).toEqual([]);
    expect(await createLocalStore(namespaced(raw, 'backup:u2:')).list()).toEqual([]);
  });
  it('treats a malformed id as not found without a request', async () => {
    const store = createSupabaseStore('http://127.0.0.1:9', 'key', async () => 't');
    expect(await store.get('not-a-uuid')).toBeNull();
  });
});
