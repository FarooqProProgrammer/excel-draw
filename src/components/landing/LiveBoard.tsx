import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { boardImage } from '../../lib/board';
import type { CanvasElement } from '../../types/canvas';

const W = 720;
const H = 500;

interface Node {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  kind: 'sticky' | 'rect';
}

const START: Node[] = [
  { id: 'idea', label: 'Idea: a weekly demo', x: 50, y: 70, w: 170, h: 150, fill: '#fef08a', kind: 'sticky' },
  { id: 'plan', label: 'Plan the agenda', x: 330, y: 60, w: 190, h: 80, fill: '#f1f5f9', kind: 'rect' },
  { id: 'show', label: 'Show the work', x: 480, y: 250, w: 190, h: 80, fill: '#ecfdf5', kind: 'rect' },
  { id: 'ask', label: 'Collect questions', x: 180, y: 340, w: 170, h: 120, fill: '#bfdbfe', kind: 'sticky' },
];
const LINKS: [string, string][] = [['idea', 'plan'], ['plan', 'show'], ['show', 'ask']];

const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), max);

/** Point where the line from `a`'s centre towards `b` leaves `a`. */
function edge(a: Node, b: Node) {
  const cx = a.x + a.w / 2;
  const cy = a.y + a.h / 2;
  const dx = b.x + b.w / 2 - cx;
  const dy = b.y + b.h / 2 - cy;
  const t = Math.min(a.w / 2 / Math.abs(dx || 1), a.h / 2 / Math.abs(dy || 1));
  return { x: cx + dx * t * 1.08, y: cy + dy * t * 1.08 };
}

function toElements(nodes: Node[]): CanvasElement[] {
  const base = { stroke: '#1c1917', strokeWidth: 2, opacity: 1 };
  const arrows = LINKS.map(([from, to]): CanvasElement => {
    const a = nodes.find((n) => n.id === from)!;
    const b = nodes.find((n) => n.id === to)!;
    const start = edge(a, b);
    const end = edge(b, a);
    return { ...base, id: `arrow_${from}_${to}`, type: 'arrow', fill: 'transparent', x: start.x, y: start.y, points: [0, 0, end.x - start.x, end.y - start.y] };
  });
  const shapes = nodes.flatMap((n): CanvasElement[] => {
    const box = { ...base, id: n.id, x: n.x, y: n.y, width: n.w, height: n.h, fill: n.fill };
    if (n.kind === 'sticky') {
      return [{ ...box, type: 'sticky', stroke: '#ca8a04', strokeWidth: 1, text: n.label, fontSize: 19 }];
    }
    return [
      { ...box, type: 'rect' },
      { ...base, id: `${n.id}_text`, type: 'text', x: n.x + 20, y: n.y + n.h / 2 - 12, text: n.label, fontSize: 18, fill: '#1c1917', strokeWidth: 1 },
    ];
  });
  return [...arrows, ...shapes];
}

/** The same drawing in night colours, for this page only. The editor gets the originals. */
function atNight(el: CanvasElement): CanvasElement {
  if (el.type === 'arrow') return { ...el, stroke: '#ff7a45' };
  if (el.type === 'rect') return { ...el, fill: '#171a24', stroke: '#5fe3d0' };
  if (el.type === 'text') return { ...el, fill: '#f2eee8' };
  return el;
}

/** A small working board: drag a card, or focus it and use the arrow keys. */
export function LiveBoard({ onOpen, busy }: { onOpen: (elements: CanvasElement[]) => void; busy: boolean }) {
  const [nodes, setNodes] = useState(START);
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const board = useRef<HTMLDivElement>(null);

  const move = (id: string, x: number, y: number) =>
    setNodes((all) => all.map((n) => (n.id === id ? { ...n, x: clamp(x, W - n.w), y: clamp(y, H - n.h) } : n)));

  function point(e: PointerEvent) {
    const r = board.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  }

  function onKeyDown(e: KeyboardEvent, n: Node) {
    const step = e.shiftKey ? 40 : 10;
    const by: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
    };
    const d = by[e.key];
    if (!d) return;
    e.preventDefault();
    move(n.id, n.x + d[0], n.y + d[1]);
  }

  return (
    <figure className="m-0">
      <div ref={board} data-board className="ec-board relative rounded-3xl border border-[var(--color-rule)] overflow-hidden" style={{ aspectRatio: `${W} / ${H}` }}>
        <img src={boardImage(toElements(nodes).map(atNight), { x: 0, y: 0, width: W, height: H })} alt="A board with two sticky notes and two boxes joined by arrows" className="absolute inset-0 w-full h-full" draggable={false} />
        {nodes.map((n) => (
          <button
            key={n.id}
            type="button"
            aria-label={`Move “${n.label}”`}
            className="absolute rounded-md cursor-grab active:cursor-grabbing touch-none hover:outline-2 hover:outline-dashed hover:outline-[var(--color-accent)] focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
            style={{ left: `${(n.x / W) * 100}%`, top: `${(n.y / H) * 100}%`, width: `${(n.w / W) * 100}%`, height: `${(n.h / H) * 100}%` }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              const p = point(e);
              drag.current = { id: n.id, dx: p.x - n.x, dy: p.y - n.y };
            }}
            onPointerMove={(e) => {
              if (drag.current?.id !== n.id) return;
              const p = point(e);
              move(n.id, p.x - drag.current.dx, p.y - drag.current.dy);
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onKeyDown={(e) => onKeyDown(e, n)}
          />
        ))}
      </div>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--color-neutral)]">
        <span>Sample board. Drag a card to try it.</span>
        <button type="button" className="btn btn-sm btn-secondary" disabled={busy} onClick={() => onOpen(toElements(nodes))}>
          Open this in the editor
        </button>
      </figcaption>
    </figure>
  );
}
