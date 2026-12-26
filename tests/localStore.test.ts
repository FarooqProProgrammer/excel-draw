import { describe, expect, it } from 'vitest';
import { createLocalStore } from '../src/storage/localStore';
import type { Drawing } from '../src/storage/types';
import { memoryStorage, drawing } from './helpers';

describe('local store', () => {
  it('round-trips a drawing', async () => {
    const s = createLocalStore(memoryStorage());
    const d: Drawing = drawing('a');
    await s.save(d);
    expect(await s.get('a')).toEqual(d);
  });
  it('lists newest first and removes', async () => {
    const s = createLocalStore(memoryStorage());
    await s.save(drawing('old', 1));
    await s.save(drawing('new', 2));
    expect((await s.list()).map((d) => d.id)).toEqual(['new', 'old']);
    await s.remove('new');
    expect((await s.list()).map((d) => d.id)).toEqual(['old']);
    expect(await s.get('new')).toBeNull();
  });
  it('survives corrupt data', async () => {
    const m = memoryStorage({ exceldraw_index: '{nope', exceldraw_drawing_x: '{nope' });
    const s = createLocalStore(m);
    expect(await s.list()).toEqual([]);
    expect(await s.get('x')).toBeNull();
  });
  it('rejects save when storage is full', async () => {
    const m = memoryStorage();
    m.setItem = () => { throw new Error('QuotaExceededError'); };
    await expect(createLocalStore(m).save(drawing('a'))).rejects.toThrow('Quota');
  });
  it('gives legacy drawings a uuid and keeps their content', async () => {
    const m = memoryStorage({
      exceldraw_index: JSON.stringify([{ id: 'drawing_abc_1', title: 'Old', createdAt: 1, updatedAt: 2 }]),
      exceldraw_drawing_drawing_abc_1: JSON.stringify({ id: 'drawing_abc_1', title: 'Old', elements: [{ id: 'e' }], createdAt: 1, updatedAt: 2 }),
    });
    const [d] = await createLocalStore(m).list();
    expect(d.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(d.elements).toEqual([{ id: 'e' }]);
    expect((await createLocalStore(m).list()).map((x) => x.id)).toEqual([d.id]);
  });
});
