import { describe, expect, it } from 'vitest';
import { openLatest } from '../src/storage/openLatest';
import { drawing, memoryStore } from './helpers';

describe('openLatest', () => {
  it('returns the newest drawing', async () => {
    const s = memoryStore();
    await s.save(drawing('a'));
    expect((await openLatest(s)).id).toBe('a');
  });
  it('creates only one drawing when asked twice at once', async () => {
    const s = memoryStore();
    const [x, y] = await Promise.all([openLatest(s), openLatest(s)]);
    expect(x.id).toBe(y.id);
    expect(s.data.size).toBe(1);
  });
});
