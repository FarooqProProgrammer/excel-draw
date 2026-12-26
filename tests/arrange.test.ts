import { describe, expect, it } from 'vitest';
import { align, cloneElements, distribute, reorder } from '../src/lib/arrange';
import type { CanvasElement } from '../src/types/canvas';

const box = (id: string, x: number, extra: Partial<CanvasElement> = {}): CanvasElement => ({
  id, type: 'rect', x, y: 0, width: 10, height: 10, stroke: '', fill: '', strokeWidth: 1, opacity: 1, ...extra,
});
const xs = (elements: CanvasElement[]) => elements.map((el) => el.x);

describe('arrange', () => {
  it('aligns left, leaving locked elements in place', () => {
    const out = align([box('a', 5), box('b', 40), box('c', 90, { locked: true })], ['a', 'b', 'c'], 'left');
    expect(xs(out)).toEqual([5, 5, 90]);
  });
  it('spaces elements evenly', () => {
    expect(xs(distribute([box('a', 0), box('b', 12), box('c', 90)], ['a', 'b', 'c'], 'x'))).toEqual([0, 45, 90]);
  });
  it('moves the selection to the front or back', () => {
    const all = [box('a', 0), box('b', 0), box('c', 0)];
    expect(reorder(all, ['a'], 'front').map((e) => e.id)).toEqual(['b', 'c', 'a']);
    expect(reorder(all, ['c'], 'back').map((e) => e.id)).toEqual(['c', 'a', 'b']);
  });
  it('copies with new ids without distorting relative points', () => {
    const [copy] = cloneElements([box('a', 0, { points: [0, 0, 5, 5], locked: true })]);
    expect(copy.id).not.toBe('a');
    expect([copy.x, copy.points, copy.locked]).toEqual([20, [0, 0, 5, 5], undefined]);
  });
});
