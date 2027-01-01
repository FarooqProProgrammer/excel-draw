/** Content coming onto the board: copied shapes, saved drawing files, text and images. */
import type { CanvasElement } from '../types/canvas';
import { boundsOf, elementBox } from './board';

export interface Point {
  x: number;
  y: number;
}

const TYPES = ['rect', 'circle', 'diamond', 'triangle', 'star', 'hexagon', 'parallelogram', 'frame', 'arrow', 'line', 'pencil', 'highlighter', 'sticky', 'text', 'image'];
const REQUIRED = { id: 'string', x: 'number', y: 'number', stroke: 'string', fill: 'string', strokeWidth: 'number', opacity: 'number' } as const;
const OPTIONAL = { groupId: 'string', width: 'number', height: 'number', locked: 'boolean', text: 'string', fontSize: 'number', fontFamily: 'string', fontStyle: 'string', align: 'string', lineHeight: 'number', src: 'string', rotation: 'number', scaleX: 'number', scaleY: 'number' } as const;

const isA = (value: unknown, type: string) => typeof value === type && (type !== 'number' || Number.isFinite(value));
const numbers = (value: unknown) => Array.isArray(value) && value.every((v) => isA(v, 'number'));

/** One element from untrusted data, with only the known properties. */
function toElement(raw: unknown): CanvasElement | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const from = raw as Record<string, unknown>;
  if (!TYPES.includes(from.type as string)) return null;
  const out: Record<string, unknown> = { type: from.type };
  for (const [key, type] of Object.entries(REQUIRED)) {
    if (!isA(from[key], type)) return null;
    out[key] = from[key];
  }
  for (const [key, type] of Object.entries(OPTIONAL)) {
    if (isA(from[key], type)) out[key] = from[key];
  }
  for (const key of ['points', 'dash']) {
    if (from[key] === undefined) continue;
    if (!numbers(from[key])) return null;
    out[key] = from[key];
  }
  // A file must not be able to make the board load something from the network.
  if (out.src !== undefined && !String(out.src).startsWith('data:image/')) return null;
  return out as unknown as CanvasElement;
}

/** What copying puts on the system clipboard. */
export const toClipboard = (elements: CanvasElement[]) => JSON.stringify({ excelDraw: 'elements', elements });

/** The shapes in a saved drawing or a copied selection. Null if `text` is neither. */
export function parseElements(text: string): CanvasElement[] | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const list = (data as { elements?: unknown } | null)?.elements;
  if (!Array.isArray(list)) return null;
  const elements = list.map(toElement);
  return elements.every((el) => el !== null) ? elements : null;
}

/** Moves the shapes together so that the middle of their bounds lands on `point`. */
export function centreAt(elements: CanvasElement[], point: Point): CanvasElement[] {
  const box = boundsOf(elements);
  if (!box) return elements;
  const dx = point.x - box.x - box.width / 2;
  const dy = point.y - box.y - box.height / 2;
  return elements.map((el) => ({ ...el, x: el.x + dx, y: el.y + dy }));
}

export function textElement(text: string, point: Point): CanvasElement {
  const el: CanvasElement = {
    id: `text_${crypto.randomUUID()}`, type: 'text', text, fontSize: 20, fontFamily: 'sans-serif',
    x: 0, y: 0, stroke: '#1c1917', fill: '#1c1917', strokeWidth: 1, opacity: 1,
  };
  const box = elementBox(el);
  return { ...el, x: point.x - box.width / 2, y: point.y - box.height / 2 };
}

export function imageElement(src: string, width: number, height: number, point: Point): CanvasElement {
  const ratio = Math.min(1, 320 / Math.max(width, height));
  const w = width * ratio;
  const h = height * ratio;
  return {
    id: `image_${crypto.randomUUID()}`, type: 'image', src, width: w, height: h,
    x: point.x - w / 2, y: point.y - h / 2, stroke: '', fill: '', strokeWidth: 0, opacity: 1,
  };
}
