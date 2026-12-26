import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  ArrowUpRight, Check, Circle, Diamond, Eraser, Highlighter, Image as ImageIcon, Minus,
  Pencil, Plus, Square, Star, StickyNote, Triangle, Type, Hexagon, RectangleHorizontal, Zap,
} from 'lucide-react';
import { AccountButton } from '../components/AccountButton';
import { LiveBoard } from '../components/landing/LiveBoard';
import { ThemeToggle } from '../components/ThemeToggle';
import { Wordmark } from '../components/Wordmark';
import { boardImage } from '../lib/board';
import { useCreateDrawing } from '../lib/useCreateDrawing';
import { templates } from '../templates';
import type { CanvasElement } from '../types/canvas';

const nav = [
  ['#templates', 'Templates'],
  ['#tools', 'Tools'],
  ['#saving', 'Saving'],
  ['#questions', 'Questions'],
];

const previews = templates.map((t) => ({ ...t, image: boardImage(t.build()) }));

const stroke = { stroke: '#1c1917', fill: 'transparent', strokeWidth: 3, opacity: 1 };
const sample = (part: Partial<CanvasElement> & Pick<CanvasElement, 'type'>): CanvasElement => ({
  ...stroke, id: part.type, x: 90, y: 60, width: 180, height: 120, ...part,
});
const wave = [0, 60, 30, 20, 60, 55, 95, 90, 130, 45, 165, 15, 200, 50];
const tools = [
  { name: 'Rectangle', key: 'R', icon: Square, element: sample({ type: 'rect', fill: '#f1f5f9' }) },
  { name: 'Diamond', key: 'D', icon: Diamond, element: sample({ type: 'diamond', fill: '#fef3c7', points: [90, 0, 180, 60, 90, 120, 0, 60] }) },
  { name: 'Circle', key: 'C', icon: Circle, element: sample({ type: 'circle', x: 120, width: 120, fill: '#ecfdf5' }) },
  { name: 'Triangle', key: 'Y', icon: Triangle, element: sample({ type: 'triangle', fill: '#ffedd5', points: [90, 0, 180, 120, 0, 120] }) },
  { name: 'Hexagon', key: 'X', icon: Hexagon, element: sample({ type: 'hexagon', fill: '#f1f5f9', points: [45, 0, 135, 0, 180, 60, 135, 120, 45, 120, 0, 60] }) },
  { name: 'Parallelogram', key: 'G', icon: RectangleHorizontal, element: sample({ type: 'parallelogram', fill: '#ffe4e6', points: [36, 0, 180, 0, 144, 120, 0, 120] }) },
  { name: 'Star', key: 'S', icon: Star, element: sample({ type: 'line', fill: 'none', points: [90, 0, 112, 42, 160, 48, 125, 80, 134, 125, 90, 102, 46, 125, 55, 80, 20, 48, 68, 42, 90, 0] }) },
  { name: 'Arrow', key: 'A', icon: ArrowUpRight, element: sample({ type: 'arrow', y: 180, points: [0, 0, 180, -120] }) },
  { name: 'Line', key: 'L', icon: Minus, element: sample({ type: 'line', y: 120, points: [0, 0, 180, 0] }) },
  { name: 'Pencil', key: 'P', icon: Pencil, element: sample({ type: 'pencil', x: 80, points: wave }) },
  { name: 'Highlighter', key: 'B', icon: Highlighter, element: sample({ type: 'highlighter', x: 80, stroke: '#facc15', strokeWidth: 22, opacity: 0.55, points: wave }) },
  { name: 'Sticky note', key: 'N', icon: StickyNote, element: sample({ type: 'sticky', x: 105, y: 45, width: 150, height: 150, fill: '#fef08a', stroke: '#ca8a04', text: 'Call the printer on Friday', fontSize: 18 }) },
  { name: 'Text', key: 'T', icon: Type, element: sample({ type: 'text', x: 75, y: 100, fill: '#1c1917', text: 'A plain label', fontSize: 30 }) },
  { name: 'Image', key: 'I', icon: ImageIcon, element: null },
  { name: 'Laser pointer', key: 'K', icon: Zap, element: null },
  { name: 'Eraser', key: 'E', icon: Eraser, element: null },
];

const noteSample: CanvasElement[] = [
  sample({ type: 'sticky', id: 'a', x: 0, y: 0, width: 230, height: 230, fill: '#fef08a', stroke: '#ca8a04', fontSize: 18, text: 'Before the launch\n\n[x] Write the page\n[x] Check on a phone\n[ ] Send the email' }),
  sample({ type: 'sticky', id: 'b', x: 260, y: 40, width: 230, height: 230, fill: '#bfdbfe', stroke: '#ca8a04', fontSize: 18, text: 'Agenda\n\n1. Numbers\n2. Open bugs\n3. Next release' }),
];

const shortcuts = [
  ['Undo', 'Ctrl Z'], ['Redo', 'Ctrl Y'], ['Select all', 'Ctrl A'], ['Duplicate', 'Ctrl D'],
  ['Group', 'Ctrl G'], ['Lock', 'Ctrl Shift L'], ['Bring to front', 'Ctrl ]'], ['Copy and paste', 'Ctrl C / V'], ['Ungroup', 'Ctrl Shift G'], ['Delete', 'Delete'], ['Select tool', 'V'], ['Pan', 'H'],
];

const questions = [
  ['Do I need an account?', 'No. You can start drawing at once. Your drawings are saved in this browser.'],
  ['What happens to those drawings when I sign in?', 'Your drawings page offers to import them into your account. Each browser copy is removed only after its upload succeeds.'],
  ['Can other people see my drawings?', 'Only your account can open the drawings saved to it. There are no share links or live editing with others yet.'],
  ['Does it work on a phone?', 'Yes. You can draw by touch, and the tools move to the bottom of the screen.'],
  ['Can I take my work with me?', 'Yes. Export a PNG of what is on screen at 1x, 2x or 3x, or download the whole drawing as a JSON file.'],
];

function Section({ id, title, lead, children, className = '' }: { id?: string; title: string; lead?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`px-5 sm:px-8 py-20 sm:py-28 ${className}`}>
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight max-w-2xl">{title}</h2>
        {lead && <p className="mt-4 text-lg text-[var(--color-neutral)] max-w-xl">{lead}</p>}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

const choice = (active: boolean) =>
  `btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`;

export function Landing() {
  const { create, busy, error } = useCreateDrawing();
  const [templateId, setTemplateId] = useState(previews[0].id);
  const [toolName, setToolName] = useState('Sticky note');
  const template = previews.find((t) => t.id === templateId)!;
  const tool = tools.find((t) => t.name === toolName)!;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-[var(--color-rule)] bg-[color-mix(in_oklch,var(--color-paper)_92%,transparent)] backdrop-blur">
        <div className="max-w-6xl mx-auto h-16 px-5 sm:px-8 flex items-center justify-between gap-4">
          <Wordmark />
          <nav aria-label="Page" className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--color-neutral)]">
            {nav.map(([href, label]) => (
              <a key={href} href={href} className="link !no-underline !text-inherit hover:!text-[var(--color-ink)]">{label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AccountButton />
            <Link to="/dashboard" className="btn btn-sm btn-primary max-[420px]:hidden">Open app</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="px-5 sm:px-8 pt-12 pb-16 sm:pt-20">
          <div className="max-w-6xl mx-auto grid gap-10 lg:grid-cols-[5fr_7fr] lg:items-center">
            <div>
              <h1 className="text-4xl sm:text-5xl xl:text-6xl font-bold tracking-tight leading-[1.05]">A whiteboard for working ideas out</h1>
              <p className="mt-5 text-lg text-[var(--color-neutral)] max-w-md">Diagrams, sticky notes and freehand sketches. Start without an account.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/draw" className="btn btn-lg btn-primary">Start drawing</Link>
                <Link to="/dashboard" className="btn btn-lg btn-secondary">Your drawings</Link>
              </div>
              {error && <p role="alert" className="mt-3 text-sm text-[var(--color-danger)]">{error}</p>}
            </div>
            <LiveBoard busy={busy} onOpen={(elements) => void create('Weekly demo', elements)} />
          </div>
        </section>

        <Section id="templates" title="Start from a template" lead="Pick a layout, then change anything on it." className="bg-[var(--color-paper-2)]">
          <div role="group" aria-label="Templates" className="flex flex-wrap gap-2">
            {previews.map((t) => (
              <button key={t.id} type="button" aria-pressed={t.id === templateId} className={choice(t.id === templateId)} onClick={() => setTemplateId(t.id)}>{t.name}</button>
            ))}
          </div>
          <div className="mt-4 canvas-surface dot-grid rounded-2xl border border-[var(--color-rule)] p-4 sm:p-8">
            <img src={template.image} alt={`${template.name} template: ${template.about}`} className="w-full h-[240px] sm:h-[420px] object-contain" />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[var(--color-neutral)]">{template.about}</p>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void create(template.name, template.build())}>
              <Plus className="w-4 h-4" /> Use this template
            </button>
          </div>
        </Section>

        <Section id="tools" title="Sixteen tools, one key each" lead="Choose a tool to see what it puts on the board.">
          <div className="grid gap-6 lg:grid-cols-[7fr_5fr]">
            <div role="group" aria-label="Tools" className="grid grid-cols-2 sm:grid-cols-3 gap-2 content-start">
              {tools.map(({ name, key, icon: Icon }) => (
                <button key={name} type="button" aria-pressed={name === toolName} onClick={() => setToolName(name)} className={`${choice(name === toolName)} !justify-start !min-h-11`}>
                  <Icon className="w-4 h-4 shrink-0" />
                  {name}
                  <kbd className="ml-auto font-mono text-xs opacity-70">{key}</kbd>
                </button>
              ))}
            </div>
            <div className="canvas-surface dot-grid rounded-2xl border border-[var(--color-rule)] min-h-64 flex items-center justify-center p-6 text-center">
              {tool.element ? (
                <img src={boardImage([tool.element], { x: 0, y: 0, width: 360, height: 240 })} alt={`Sample made with the ${tool.name} tool`} className="w-full max-w-sm" />
              ) : (
                <p className="text-[var(--color-neutral)] max-w-60">
                  {tool.name === 'Image' ? 'Adds a picture from your device to the board.' : tool.name === 'Laser pointer' ? 'Draws a red trail while you point. It fades and is never saved.' : 'Click a shape to remove it. A grouped shape takes its group with it.'}
                </p>
              )}
            </div>
          </div>
        </Section>

        <Section title="Notes that hold a list" lead="Turn any note or label into bullets, numbers or a checklist." className="bg-[var(--color-paper-2)]">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div className="canvas-surface dot-grid rounded-2xl border border-[var(--color-rule)] p-6">
              <img src={boardImage(noteSample)} alt="Two sticky notes, one with a checklist and one with a numbered list" className="w-full" />
            </div>
            <ul className="space-y-3 text-lg">
              {['Three heading sizes and body text', 'Bold, italic and three alignments', 'Sans, hand, mono and serif letters', 'Seven ink colours and six fills'].map((item) => (
                <li key={item} className="flex gap-3">
                  <Check className="w-5 h-5 mt-1 shrink-0 text-[var(--color-accent)]" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Section>

        <Section id="saving" title="It saves while you draw" lead="The editor shows whether your last change is stored. If a save fails, it says so and lets you retry.">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[var(--color-rule)] bg-[var(--color-card)] p-6 sm:p-8">
              <h3 className="text-xl font-bold">Without an account</h3>
              <p className="mt-2 text-[var(--color-neutral)]">Drawings stay in this browser. Clearing its site data removes them.</p>
              <Link to="/draw" className="btn btn-secondary mt-6">Draw as a guest</Link>
            </div>
            <div className="rounded-2xl bg-[var(--color-accent)] text-[var(--primary-foreground)] p-6 sm:p-8">
              <h3 className="text-xl font-bold">With an account</h3>
              <p className="mt-2">Open your drawings on any device. Only your account can read them. A browser copy is kept until a change reaches your account.</p>
              <Link to="/sign-up" className="btn mt-6 bg-[var(--color-card)] text-[var(--color-ink)]">Create an account</Link>
            </div>
          </div>
        </Section>

        <Section title="Take it anywhere" className="bg-[var(--color-paper-2)]">
          <dl className="grid gap-8 sm:grid-cols-2 max-w-3xl">
            <div>
              <dt className="text-xl font-bold">PNG image</dt>
              <dd className="mt-2 text-[var(--color-neutral)]">What is on screen, at 1x, 2x or 3x, ready for a slide or a message.</dd>
            </div>
            <div>
              <dt className="text-xl font-bold">JSON file</dt>
              <dd className="mt-2 text-[var(--color-neutral)]">Every shape in the drawing, as data you can keep or process.</dd>
            </div>
          </dl>
        </Section>

        <Section title="Keep your hands on the keys">
          <dl className="grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
            {shortcuts.map(([name, keys]) => (
              <div key={name} className="flex items-center justify-between gap-4 py-3">
                <dt className="font-medium">{name}</dt>
                <dd><kbd className="rounded-md border border-[var(--color-rule)] bg-[var(--color-card)] px-2 py-1 font-mono text-xs">{keys}</kbd></dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="questions" title="Questions" className="bg-[var(--color-paper-2)]">
          <div className="max-w-3xl space-y-2">
            {questions.map(([q, a]) => (
              <details key={q} className="group rounded-xl border border-[var(--color-rule)] bg-[var(--color-card)] px-5">
                <summary className="link !no-underline !text-inherit flex items-center justify-between gap-4 py-4 font-semibold cursor-pointer list-none">
                  {q}
                  <Plus className="w-4 h-4 shrink-0 transition-transform group-open:rotate-45" />
                </summary>
                <p className="pb-5 text-[var(--color-neutral)]">{a}</p>
              </details>
            ))}
          </div>
        </Section>

        <section className="px-5 sm:px-8 py-24 text-center">
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight">Put the first box down</h2>
          <Link to="/draw" className="btn btn-lg btn-primary mt-8">Start drawing</Link>
        </section>
      </main>

      <footer className="border-t border-[var(--color-rule)] px-5 sm:px-8 py-8">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-sm text-[var(--color-neutral)]">
          <Wordmark />
          <nav aria-label="Footer" className="flex flex-wrap gap-5">
            <Link to="/dashboard" className="link !no-underline !text-inherit">Your drawings</Link>
            <Link to="/sign-in" className="link !no-underline !text-inherit">Sign in</Link>
            <Link to="/sign-up" className="link !no-underline !text-inherit">Create account</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
