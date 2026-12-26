import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAutosave } from '../src/storage/autosave';
import { drawing, memoryStore } from './helpers';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('autosave', () => {
  it('debounces to one save of the latest version', async () => {
    const store = memoryStore();
    const save = vi.spyOn(store, 'save');
    const status: string[] = [];
    const a = createAutosave(store, 1000, (s) => status.push(s));
    a.schedule(drawing('a', 1));
    a.schedule(drawing('a', 2));
    await vi.advanceTimersByTimeAsync(1000);
    expect(save).toHaveBeenCalledTimes(1);
    expect(store.data.get('a')?.updatedAt).toBe(2);
    expect(status.at(-1)).toBe('saved');
  });
  it('flush writes a pending edit before the next drawing is scheduled', async () => {
    const store = memoryStore();
    const a = createAutosave(store, 1000, () => {});
    a.schedule(drawing('a'));
    await a.flush();
    a.schedule(drawing('b'));
    await vi.advanceTimersByTimeAsync(1000);
    expect([...store.data.keys()]).toEqual(['a', 'b']);
  });
  it('scheduling another drawing does not drop the pending one', async () => {
    const store = memoryStore();
    const a = createAutosave(store, 1000, () => {});
    a.schedule(drawing('a'));
    a.schedule(drawing('b'));
    await vi.advanceTimersByTimeAsync(1000);
    expect([...store.data.keys()].sort()).toEqual(['a', 'b']);
  });
  it('reports error, never saved, and keeps a backup copy', async () => {
    const backup = memoryStore();
    const status: string[] = [];
    const a = createAutosave(memoryStore(new Set(['a'])), 1000, (s) => status.push(s), backup);
    a.schedule(drawing('a'));
    await vi.advanceTimersByTimeAsync(1000);
    expect(status).toEqual(['saving', 'error']);
    expect(backup.data.has('a')).toBe(true);
  });
  it('removes the backup once a later save succeeds', async () => {
    const fail = new Set(['a']);
    const backup = memoryStore();
    const a = createAutosave(memoryStore(fail), 1000, () => {}, backup);
    a.schedule(drawing('a'));
    await a.flush();
    fail.clear();
    a.schedule(drawing('a', 2));
    await a.flush();
    expect(backup.data.has('a')).toBe(false);
  });
});
