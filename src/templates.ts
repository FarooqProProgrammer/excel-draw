/** Starter drawings. Each call to `build` returns new element ids. */
import type { CanvasElement } from './types/canvas';

const INK = '#1c1917';
const BLUE = '#0369a1';

function el(part: Partial<CanvasElement> & Pick<CanvasElement, 'type' | 'x' | 'y'>): CanvasElement {
  return {
    id: `${part.type}_${crypto.randomUUID()}`,
    stroke: INK,
    fill: 'transparent',
    strokeWidth: 2,
    opacity: 1,
    ...part,
  };
}

const rect = (x: number, y: number, width: number, height: number, fill = 'transparent', stroke = INK) =>
  el({ type: 'rect', x, y, width, height, fill, stroke });
const circle = (x: number, y: number, size: number, fill = 'transparent') =>
  el({ type: 'circle', x, y, width: size, height: size, fill });
const diamond = (x: number, y: number, w: number, h: number, fill = 'transparent') =>
  el({ type: 'diamond', x, y, width: w, height: h, fill, points: [w / 2, 0, w, h / 2, w / 2, h, 0, h / 2] });
const arrow = (x: number, y: number, dx: number, dy: number) =>
  el({ type: 'arrow', x, y, points: [0, 0, dx, dy] });
const line = (x: number, y: number, dx: number, dy: number, stroke = INK) =>
  el({ type: 'line', x, y, points: [0, 0, dx, dy], stroke });
const text = (x: number, y: number, value: string, fontSize = 17, fontStyle = 'normal') =>
  el({ type: 'text', x, y, text: value, fontSize, fontStyle, fontFamily: 'sans-serif', fill: INK, strokeWidth: 1 });
const sticky = (x: number, y: number, value: string, fill: string, size = 150) =>
  el({ type: 'sticky', x, y, width: size, height: size, text: value, fontSize: 16, fontFamily: 'sans-serif', fill, stroke: '#ca8a04', strokeWidth: 1 });

export interface Template {
  id: string;
  name: string;
  about: string;
  build: () => CanvasElement[];
}

const frame = (x: number, name: string) =>
  el({ type: 'frame', x, y: 80, width: 210, height: 420, text: name, stroke: '#94a3b8', fill: '' });

export const templates: Template[] = [
  {
    id: 'kanban',
    name: 'Kanban',
    about: 'To do, doing and done',
    build: () => [
      frame(80, 'To do'),
      frame(314, 'Doing'),
      frame(548, 'Done'),
      sticky(110, 110, 'Draft the brief', '#fef08a'),
      sticky(110, 276, 'Book a review', '#fef08a'),
      sticky(344, 110, 'Design the screens', '#bfdbfe'),
      sticky(578, 110, 'Pick a name', '#bbf7d0'),
    ],
  },
  {
    id: 'flowchart',
    name: 'Flowchart',
    about: 'Steps and one decision',
    build: () => [
      rect(80, 60, 180, 70, '#f1f5f9'),
      text(130, 84, 'Request'),
      arrow(170, 130, 0, 46),
      diamond(70, 180, 200, 120, '#fef3c7'),
      text(132, 230, 'Approved?'),
      arrow(270, 240, 90, 0),
      text(294, 214, 'No', 15),
      rect(364, 205, 160, 70, '#ffe4e6'),
      text(402, 229, 'Revise'),
      arrow(170, 300, 0, 50),
      text(182, 312, 'Yes', 15),
      rect(80, 354, 180, 70, '#ecfdf5'),
      text(147, 378, 'Build'),
    ],
  },
  {
    id: 'retro',
    name: 'Retro board',
    about: 'Three columns of notes',
    build: () => [
      text(80, 50, 'Went well', 22, 'bold'),
      text(330, 50, 'To improve', 22, 'bold'),
      text(580, 50, 'Next actions', 22, 'bold'),
      sticky(80, 100, 'Releases went out on time', '#bbf7d0'),
      sticky(80, 266, 'Faster reviews', '#bbf7d0'),
      sticky(330, 100, 'Unclear bug reports', '#fecaca'),
      sticky(580, 100, 'Add a report form', '#fef08a'),
      sticky(580, 266, 'Rotate who triages', '#fef08a'),
    ],
  },
  {
    id: 'mindmap',
    name: 'Mind map',
    about: 'One idea and its branches',
    build: () => [
      line(345, 225, -145, -100, BLUE),
      line(455, 225, 145, -100, BLUE),
      line(345, 285, -145, 100, BLUE),
      line(455, 285, 145, 100, BLUE),
      circle(325, 180, 150, '#f1f5f9'),
      text(352, 244, 'Launch plan', 18, 'bold'),
      rect(60, 70, 160, 60, '#fef3c7'),
      text(106, 89, 'Audience'),
      rect(580, 70, 160, 60, '#ecfdf5'),
      text(625, 89, 'Message'),
      rect(60, 380, 160, 60, '#ffe4e6'),
      text(108, 399, 'Channels'),
      rect(580, 380, 160, 60, '#ffedd5'),
      text(635, 399, 'Dates'),
    ],
  },
  {
    id: 'wireframe',
    name: 'Wireframe',
    about: 'A rough app screen',
    build: () => [
      rect(80, 60, 620, 420),
      line(80, 112, 620, 0),
      text(100, 76, 'Product', 18, 'bold'),
      circle(652, 70, 30, '#f1f5f9'),
      rect(100, 132, 150, 328, '#f1f5f9'),
      text(116, 150, 'Home\nProjects\nSettings', 16),
      text(276, 138, 'Projects', 24, 'bold'),
      rect(276, 190, 192, 120),
      rect(488, 190, 192, 120),
      rect(276, 330, 404, 130),
      line(296, 364, 250, 0, '#475569'),
      line(296, 396, 340, 0, '#475569'),
      line(296, 428, 200, 0, '#475569'),
    ],
  },
];
