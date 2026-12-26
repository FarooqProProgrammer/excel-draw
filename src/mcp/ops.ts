/** Pure element operations for MCP commands. */
import { elementBox } from '../lib/board';
import type { CanvasElement } from '../types/canvas';

export interface ElementSpec {
  id?: string;
  type?: CanvasElement['type'];
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  points?: number[];
  text?: string;
  stroke?: string;
  fill?: string;
  strokeWidth?: number;
  opacity?: number;
  fontSize?: number;
  fontStyle?: string;
  align?: 'left' | 'center' | 'right';
  lineStyle?: 'solid' | 'dashed' | 'dotted';
  rotation?: number;
}

/** Outline points of polygon shapes, relative to their x and y. */
function polygon(type: string, w: number, h: number): number[] | undefined {
  if (type === 'diamond') return [w / 2, 0, w, h / 2, w / 2, h, 0, h / 2];
  if (type === 'triangle') return [w / 2, 0, w, h, 0, h];
  if (type === 'hexagon') return [w * 0.25, 0, w * 0.75, 0, w, h / 2, w * 0.75, h, w * 0.25, h, 0, h / 2];
  if (type === 'parallelogram') return [w * 0.2, 0, w, 0, w * 0.8, h, 0, h];
  return undefined;
}

const dash = (style: ElementSpec['lineStyle'], width: number) =>
  style === 'dashed' ? [width * 3, width * 2.5] : style === 'dotted' ? [width, width * 1.6] : undefined;

const defined = <T extends object>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;

export function buildElement(spec: ElementSpec): CanvasElement {
  const type = spec.type ?? 'rect';
  const sticky = type === 'sticky';
  const linear = ['line', 'arrow', 'pencil', 'highlighter'].includes(type);
  const width = spec.width ?? (sticky ? 140 : type === 'frame' ? 320 : 160);
  const height = spec.height ?? (sticky ? 140 : type === 'frame' ? 240 : 90);
  const strokeWidth = spec.strokeWidth ?? (type === 'highlighter' ? 16 : type === 'text' || sticky ? 1 : 2);
  const stroke = spec.stroke ?? (sticky ? '#ca8a04' : type === 'frame' ? '#94a3b8' : '#1c1917');
  const fill = spec.fill
    ?? (sticky ? '#fef08a' : type === 'text' || type === 'arrow' ? stroke : type === 'frame' ? '' : 'transparent');
  return {
    id: `${type}_${crypto.randomUUID()}`,
    type,
    x: spec.x ?? 100,
    y: spec.y ?? 100,
    ...(linear ? { points: spec.points ?? [0, 0, width, 0] } : type === 'text' ? {} : { width, height, points: polygon(type, width, height) }),
    stroke,
    fill,
    strokeWidth,
    opacity: spec.opacity ?? (type === 'highlighter' ? 0.4 : 1),
    dash: dash(spec.lineStyle, strokeWidth),
    ...defined({
      text: spec.text ?? (type === 'frame' ? 'Frame' : undefined),
      fontSize: spec.fontSize ?? (sticky ? 15 : type === 'text' ? 20 : undefined),
      fontStyle: spec.fontStyle,
      align: spec.align,
      rotation: spec.rotation,
    }),
  };
}

const LABELLED = ['rect', 'circle', 'diamond', 'triangle', 'star', 'hexagon', 'parallelogram'];

/**
 * A shape plus, when text is given for it, a label. The canvas draws no text on
 * shapes, so the label is a text element in a group with the shape.
 */
export function buildLabelled(spec: ElementSpec): CanvasElement[] {
  const shape = buildElement(spec);
  if (!spec.text || !LABELLED.includes(shape.type)) return [shape];
  delete shape.text;
  const fontSize = spec.fontSize ?? 16;
  const lines = spec.text.split('\n');
  const longest = Math.max(...lines.map((line) => line.length));
  const groupId = `lbl_${crypto.randomUUID()}`;
  const label = buildElement({
    type: 'text',
    text: spec.text,
    fontSize,
    x: shape.x + (shape.width! - longest * fontSize * 0.55) / 2,
    y: shape.y + (shape.height! - lines.length * fontSize * 1.2) / 2,
  });
  return [{ ...shape, groupId }, { ...label, groupId }];
}

/** Applies the given fields of a spec to an existing element. */
export function patchElement(el: CanvasElement, spec: ElementSpec): CanvasElement {
  const { id: _id, type: _type, lineStyle, ...fields } = spec;
  const next: CanvasElement = { ...el, ...defined(fields) };
  if (spec.width !== undefined || spec.height !== undefined) {
    next.points = polygon(el.type, next.width ?? 0, next.height ?? 0) ?? next.points;
  }
  if (lineStyle) next.dash = dash(lineStyle, next.strokeWidth);
  return next;
}

/** An arrow from the edge of one element to the edge of another. */
export function connector(from: CanvasElement, to: CanvasElement): CanvasElement {
  const [a, b] = [elementBox(from), elementBox(to)];
  const edge = (box: typeof a, other: typeof a) => {
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const dx = other.x + other.width / 2 - cx;
    const dy = other.y + other.height / 2 - cy;
    const t = Math.min(box.width / 2 / Math.abs(dx || 1), box.height / 2 / Math.abs(dy || 1), 1);
    return { x: cx + dx * t, y: cy + dy * t };
  };
  const start = edge(a, b);
  const end = edge(b, a);
  return buildElement({ type: 'arrow', x: start.x, y: start.y, points: [0, 0, end.x - start.x, end.y - start.y] });
}
