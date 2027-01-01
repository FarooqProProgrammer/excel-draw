import { describe, expect, it } from 'vitest';
import { centreAt, imageElement, parseElements, textElement, toClipboard } from '../src/lib/importBoard';
import type { CanvasElement } from '../src/types/canvas';

const rect: CanvasElement = { id: 'a', type: 'rect', x: 10, y: 20, width: 100, height: 50, stroke: '#000', fill: 'transparent', strokeWidth: 2, opacity: 1, groupId: 'g' };
const file = (...elements: unknown[]) => JSON.stringify({ title: 't', elements });

describe('parseElements', () => {
  it('reads back copied shapes', () => {
    expect(parseElements(toClipboard([rect]))).toEqual([rect]);
  });
  it('reads a saved drawing file', () => {
    expect(parseElements(file(rect))).toEqual([rect]);
  });
  it('returns null for anything that is not a drawing', () => {
    for (const text of ['hello', '{"a":1}', '[1,2]', 'null', file({ ...rect, type: 'script' }), file({ ...rect, x: '1' }), file(rect, null), file({ ...rect, points: [1, 'a'] })]) {
      expect(parseElements(text), text).toBeNull();
    }
  });
  it('rejects an image that would load from elsewhere', () => {
    expect(parseElements(file({ ...rect, type: 'image', src: 'https://example.com/t.png' }))).toBeNull();
    expect(parseElements(file({ ...rect, type: 'image', src: 'data:image/png;base64,AA' }))).toHaveLength(1);
  });
  it('drops unknown properties and wrongly typed optional ones', () => {
    expect(parseElements(file({ ...rect, extra: 1, rotation: 'x' }))).toEqual([rect]);
  });
});

describe('placement', () => {
  it('centres shapes on a point, keeping their layout', () => {
    const out = centreAt([rect, { ...rect, id: 'b', x: 210 }], { x: 0, y: 0 });
    expect(out.map((e) => [e.x, e.y])).toEqual([[-150, -25], [50, -25]]);
  });
  it('makes a text box centred on the point', () => {
    const el = textElement('one\ntwo', { x: 100, y: 100 });
    expect([el.type, el.text, el.fontSize]).toEqual(['text', 'one\ntwo', 20]);
    expect(el.y).toBeCloseTo(100 - 27);
  });
  it('shrinks a large image to 320 on its long side', () => {
    const el = imageElement('data:image/png;base64,AA', 1600, 800, { x: 0, y: 0 });
    expect([el.width, el.height, el.x, el.y]).toEqual([320, 160, -160, -80]);
  });
});
