import { describe, expect, it } from 'vitest';
import { buildElement, buildLabelled, connector, patchElement } from '../src/mcp/ops';

describe('MCP element operations', () => {
  it('builds shapes with outline points', () => {
    const el = buildElement({ type: 'diamond', x: 0, y: 0, width: 100, height: 50 });
    expect(el.points).toEqual([50, 0, 100, 25, 50, 50, 0, 25]);
  });

  it('resizes the outline and restyles on update', () => {
    const el = buildElement({ type: 'triangle', width: 100, height: 100 });
    const next = patchElement(el, { width: 50, lineStyle: 'dashed' });
    expect(next.points).toEqual([25, 0, 50, 100, 0, 100]);
    expect(next.dash).toEqual([6, 5]);
    expect(next.id).toBe(el.id);
  });

  it('labels a shape with grouped text', () => {
    const [shape, label] = buildLabelled({ x: 0, y: 0, width: 100, height: 100, text: 'Hi' });
    expect(label.type).toBe('text');
    expect(label.groupId).toBe(shape.groupId);
    expect(shape.text).toBeUndefined();
  });

  it('connects two elements edge to edge', () => {
    const a = buildElement({ x: 0, y: 0, width: 100, height: 100 });
    const b = buildElement({ x: 300, y: 0, width: 100, height: 100 });
    const arrow = connector(a, b);
    expect([arrow.x, arrow.y, ...arrow.points!]).toEqual([100, 50, 0, 0, 200, 0]);
  });
});
