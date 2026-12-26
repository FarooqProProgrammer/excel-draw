import { describe, expect, it } from 'vitest';
import { importGuestDrawings } from '../src/storage/importGuest';
import { drawing, memoryStore } from './helpers';

describe('guest import', () => {
  it('moves everything when all uploads succeed', async () => {
    const from = memoryStore(), to = memoryStore();
    await from.save(drawing('a'));
    await from.save(drawing('b'));
    expect(await importGuestDrawings(from, to)).toEqual({ imported: 2, failed: 0 });
    expect(from.data.size).toBe(0);
    expect(to.data.size).toBe(2);
  });
  it('keeps only what failed, and a retry makes no duplicates', async () => {
    const fail = new Set(['b']);
    const from = memoryStore(), to = memoryStore(fail);
    for (const id of ['a', 'b', 'c']) await from.save(drawing(id));
    expect(await importGuestDrawings(from, to)).toEqual({ imported: 2, failed: 1 });
    expect([...from.data.keys()]).toEqual(['b']);
    fail.clear();
    expect(await importGuestDrawings(from, to)).toEqual({ imported: 1, failed: 0 });
    expect(to.data.size).toBe(3);
  });
});
