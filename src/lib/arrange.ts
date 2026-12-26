/** Layer order, alignment, distribution and copying for selected elements. */
import type { CanvasElement } from '../types/canvas';
import { boundsOf, type Box } from './board';

export type Align = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';

const uid = () => crypto.randomUUID();

/** Copies with new ids, shifted by `offset`. Groups stay grouped, locks are not copied. */
export function cloneElements(elements: CanvasElement[], offset = 20): CanvasElement[] {
  const groups = new Map<string, string>();
  return elements.map((el) => {
    if (el.groupId && !groups.has(el.groupId)) groups.set(el.groupId, `grp_${uid()}`);
    // Points are relative to x and y, so only the origin moves.
    return { ...el, id: `${el.type}_${uid()}`, groupId: el.groupId && groups.get(el.groupId), locked: undefined, x: el.x + offset, y: el.y + offset };
  });
}

export function reorder(elements: CanvasElement[], ids: string[], to: 'front' | 'back') {
  const picked = elements.filter((el) => ids.includes(el.id));
  const rest = elements.filter((el) => !ids.includes(el.id));
  return to === 'front' ? [...rest, ...picked] : [...picked, ...rest];
}

/** The selected, unlocked elements as movable units: a group counts as one. */
function units(elements: CanvasElement[], ids: string[]) {
  const byKey = new Map<string, CanvasElement[]>();
  for (const el of elements) {
    if (!ids.includes(el.id) || el.locked) continue;
    const key = el.groupId ?? el.id;
    byKey.set(key, [...(byKey.get(key) ?? []), el]);
  }
  return [...byKey.values()].map((members) => ({ members, box: boundsOf(members)! }));
}

function shift(elements: CanvasElement[], moves: Map<string, { dx: number; dy: number }>) {
  return elements.map((el) => {
    const move = moves.get(el.id);
    return move ? { ...el, x: el.x + move.dx, y: el.y + move.dy } : el;
  });
}

export function align(elements: CanvasElement[], ids: string[], to: Align) {
  const all = units(elements, ids);
  if (all.length < 2) return elements;
  const frame = boundsOf(all.flatMap((u) => u.members))!;
  const delta = (b: Box) => ({
    dx: to === 'left' ? frame.x - b.x
      : to === 'center' ? frame.x + frame.width / 2 - (b.x + b.width / 2)
      : to === 'right' ? frame.x + frame.width - (b.x + b.width)
      : 0,
    dy: to === 'top' ? frame.y - b.y
      : to === 'middle' ? frame.y + frame.height / 2 - (b.y + b.height / 2)
      : to === 'bottom' ? frame.y + frame.height - (b.y + b.height)
      : 0,
  });
  return shift(elements, new Map(all.flatMap((u) => u.members.map((m) => [m.id, delta(u.box)]))));
}

/** Makes the gaps between units equal, keeping the two outer ones in place. */
export function distribute(elements: CanvasElement[], ids: string[], axis: 'x' | 'y') {
  const size = axis === 'x' ? 'width' : 'height';
  const all = units(elements, ids).sort((a, b) => a.box[axis] - b.box[axis]);
  if (all.length < 3) return elements;
  const last = all[all.length - 1].box;
  const used = all.reduce((sum, u) => sum + u.box[size], 0);
  const gap = (last[axis] + last[size] - all[0].box[axis] - used) / (all.length - 1);
  const moves = new Map<string, { dx: number; dy: number }>();
  let next = all[0].box[axis];
  for (const { members, box } of all) {
    const d = next - box[axis];
    for (const m of members) moves.set(m.id, axis === 'x' ? { dx: d, dy: 0 } : { dx: 0, dy: d });
    next += box[size] + gap;
  }
  return shift(elements, moves);
}
