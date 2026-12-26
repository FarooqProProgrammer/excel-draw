/** Draws canvas elements as SVG, for previews and template thumbnails. */
import type { CanvasElement } from '../types/canvas';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function elementBox(el: CanvasElement): Box {
  if (el.points?.length) {
    const xs = el.points.filter((_, i) => i % 2 === 0);
    const ys = el.points.filter((_, i) => i % 2 === 1);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x: el.x + x, y: el.y + y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
  }
  if (el.type === 'text') {
    const size = el.fontSize ?? 20;
    const lines = (el.text ?? '').split('\n');
    const longest = Math.max(...lines.map((l) => l.length), 1);
    return { x: el.x, y: el.y, width: longest * size * 0.58, height: lines.length * size * 1.35 };
  }
  return { x: el.x, y: el.y, width: el.width ?? 0, height: el.height ?? 0 };
}

export function boundsOf(elements: CanvasElement[]): Box | null {
  if (!elements.length) return null;
  const boxes = elements.map(elementBox);
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return {
    x,
    y,
    width: Math.max(...boxes.map((b) => b.x + b.width)) - x,
    height: Math.max(...boxes.map((b) => b.y + b.height)) - y,
  };
}

/** A viewport that shows everything, clear of the editor's bars. Never zooms in past 100%. */
export function fitViewport(elements: CanvasElement[], width: number, height: number) {
  const box = boundsOf(elements);
  if (!box) return { x: 0, y: 0, scale: 1 };
  const side = width < 640 ? 16 : 96;
  const top = 88;
  const bottom = 96;
  const scale = Math.max(
    0.1,
    Math.min(1, (width - side * 2) / box.width, (height - top - bottom) / box.height),
  );
  return {
    scale,
    x: (width - box.width * scale) / 2 - box.x * scale,
    y: top + (height - top - bottom - box.height * scale) / 2 - box.y * scale,
  };
}

const escape = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function wrap(text: string, width: number, size: number): string[] {
  const max = Math.max(1, Math.floor(width / (size * 0.55)));
  return text.split('\n').flatMap((paragraph) => {
    const lines: string[] = [];
    let line = '';
    for (const word of paragraph.split(' ')) {
      if (line && line.length + word.length + 1 > max) {
        lines.push(line);
        line = word;
      } else {
        line = line ? `${line} ${word}` : word;
      }
    }
    return [...lines, line];
  });
}

function textSvg(el: CanvasElement, x: number, y: number, lines: string[], color: string) {
  const size = el.fontSize ?? 20;
  const bold = el.fontStyle?.includes('bold') ? ' font-weight="700"' : '';
  return lines
    .map(
      (line, i) =>
        `<text x="${x}" y="${y + size * 1.35 * i + size}" font-family="system-ui,sans-serif" font-size="${size}"${bold} fill="${color}">${escape(line)}</text>`,
    )
    .join('');
}

function shape(el: CanvasElement): string {
  const { x, y, width = 0, height = 0 } = el;
  const paint = `fill="${el.fill || 'none'}" stroke="${el.stroke || 'none'}" stroke-width="${el.strokeWidth}" opacity="${el.opacity}" stroke-linejoin="round"${el.dash ? ` stroke-dasharray="${el.dash.join(' ')}"` : ''}`;
  const points = (el.points ?? []).map((v, i) => v + (i % 2 ? y : x)).join(' ');

  switch (el.type) {
    case 'frame':
      return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="8" fill="none" stroke="${el.stroke}" stroke-width="${el.strokeWidth}"/>${textSvg({ ...el, fontSize: 16, fontStyle: 'bold' }, x, y - 26, [el.text ?? ''], '#475569')}`;
    case 'image':
      return `<image href="${escape(el.src ?? '')}" x="${x}" y="${y}" width="${width}" height="${height}"/>`;
    case 'rect':
      return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" ${paint}/>`;
    case 'circle':
      return `<circle cx="${x + width / 2}" cy="${y + height / 2}" r="${Math.max(width, height) / 2}" ${paint}/>`;
    case 'diamond':
    case 'triangle':
    case 'hexagon':
    case 'parallelogram':
      return `<polygon points="${points}" ${paint}/>`;
    case 'line':
    case 'pencil':
    case 'highlighter':
      return `<polyline points="${points}" fill="none" stroke="${el.stroke}" stroke-width="${el.strokeWidth}" opacity="${el.opacity}" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'arrow': {
      const p = el.points ?? [0, 0, 0, 0];
      const [ax, ay, bx, by] = [...p.slice(-4)].map((v, i) => v + (i % 2 ? y : x));
      const angle = Math.atan2(by - ay, bx - ax);
      const head = [angle - 0.45, angle + 0.45]
        .map((a) => `${bx - 11 * Math.cos(a)},${by - 11 * Math.sin(a)}`)
        .join(' ');
      return `<g stroke="${el.stroke}" stroke-width="${el.strokeWidth}" opacity="${el.opacity}" stroke-linecap="round"><polyline points="${points}" fill="none"/><polygon points="${bx},${by} ${head}" fill="${el.stroke}" stroke-linejoin="round"/></g>`;
    }
    case 'sticky': {
      const lines = wrap(el.text ?? '', width - 20, el.fontSize ?? 15);
      return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="${el.fill}" stroke="${el.stroke}"/>${textSvg(el, x + 10, y + 10, lines, '#1e293b')}`;
    }
    case 'text':
      return textSvg(el, x, y, (el.text ?? '').split('\n'), el.fill || el.stroke);
    default:
      return '';
  }
}

/** An SVG data URL showing `elements`, framed by `frame` or by their own bounds. */
export function boardImage(elements: CanvasElement[], frame?: Box): string {
  const b = frame ?? boundsOf(elements) ?? { x: 0, y: 0, width: 400, height: 300 };
  const pad = frame ? 0 : 24;
  const view = `${b.x - pad} ${b.y - pad} ${b.width + pad * 2} ${b.height + pad * 2}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="${b.width + pad * 2}" height="${b.height + pad * 2}">${elements.map(shape).join('')}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
