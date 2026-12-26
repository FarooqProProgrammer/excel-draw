import { Link } from 'react-router';
import { Plus } from 'lucide-react';
import { BallPit } from '../components/landing/BallPit';
import { Galaxy } from '../components/landing/Galaxy';
import { LiveBoard } from '../components/landing/LiveBoard';
import { Site } from '../components/landing/Site';
import { boardImage } from '../lib/board';
import { useCreateDrawing } from '../lib/useCreateDrawing';
import { templates } from '../templates';

const NAMES: Record<string, string> = { kanban: 'Kanban', flowchart: 'Flows', retro: 'Retros', mindmap: 'Mind maps', wireframe: 'Screens' };
const previews = templates.map((t) => ({ ...t, image: boardImage(t.build()) }));

const TOOLS = ['Rectangle', 'Diamond', 'Circle', 'Triangle', 'Hexagon', 'Slant', 'Star', 'Arrow', 'Line', 'Pencil', 'Marker', 'Sticky', 'Text', 'Frame', 'Image', 'Laser', 'Eraser'];

const STATEMENT = 'Some ideas are hard to explain in a paragraph. Draw the boxes, join them up, and the missing step shows itself.';

const steps = [
  ['Open a board', 'Sign in, then start blank or from a template.'],
  ['Put the idea down', 'Seventeen tools with a key each: shapes, arrows, notes, frames and freehand.'],
  ['Show or keep it', 'Present the frames, export a PNG or JSON, or save it to your account.'],
];

const bands = [
  ['Sketch it', 'Box it', 'Join it', 'Present it'],
  ['Autosave', 'PNG export', 'JSON export', '5 templates'],
];

const questions = [
  ['Do I need an account?', 'Yes. Sign up or sign in, and your drawings are saved to your account.'],
  ['I drew here before without an account. Where is it?', 'Sign in from the same browser and Your drawings offers to import it. Each browser copy is removed only after its upload succeeds.'],
  ['Can other people see my drawings?', 'Only your account can open the drawings saved to it. There are no share links or live editing with others yet.'],
  ['Does it work on a phone?', 'Yes. You can draw by touch, and the tools move to the bottom of the screen.'],
  ['Can I take my work with me?', 'Yes. Export a PNG of what is on screen at 1x, 2x or 3x, or download the whole drawing as a JSON file.'],
];

const letters = (word: string) => [...word].map((c, i) => <span key={i} className="ec-letter">{c}</span>);

export function Landing() {
  const { create, busy, error } = useCreateDrawing();

  return (
    <Site>
        <section className="relative min-h-dvh px-5 sm:px-10 pt-28 pb-12">
          <Galaxy />
          <div className="relative mx-auto grid max-w-[96rem] items-center gap-10 lg:grid-cols-[1fr_1fr]">
            <div>
              <h1 aria-label="Plotnook" className="ec-wide ec-name text-[clamp(4rem,11vw,10.5rem)] uppercase">
                <span aria-hidden="true" className="block">{letters('Plot')}</span>
                <span aria-hidden="true" className="block">{letters('nook')}</span>
              </h1>
              <p className="mt-8 max-w-md text-xl text-[var(--color-neutral)]">Sketch the plan before you build it. A browser whiteboard for flows, notes, mind maps and rough screens.</p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link to="/draw" className="btn btn-lg btn-primary !rounded-full !px-8">Start drawing</Link>
                <span className="ec-label">free account required</span>
              </div>
              {error && <p role="alert" className="mt-3 text-sm text-[var(--color-danger)]">{error}</p>}
            </div>
            <LiveBoard busy={busy} onOpen={(elements) => void create('Weekly demo', elements)} />
          </div>
        </section>

        <section className="px-5 sm:px-10 py-32 sm:py-48">
          <p className="mx-auto max-w-6xl text-[clamp(2rem,5vw,4.5rem)] font-semibold leading-[1.08] tracking-tight">
            {STATEMENT.split(' ').map((word, i) => <span key={i}><span className="ec-word">{word}</span> </span>)}
          </p>
        </section>

        <section id="make" aria-labelledby="make-title" className="px-5 sm:px-10 pb-32">
          <div className="mx-auto max-w-[96rem]">
            <h2 id="make-title" className="ec-label mb-6">What you make. Pick one to open it.</h2>
            <ul className="border-b border-[var(--color-rule)]">
              {previews.map((t) => (
                <li key={t.id} className="ec-row">
                  <button type="button" disabled={busy} onClick={() => void create(t.name, t.build())} className="flex w-full items-center justify-between gap-6 py-7 text-left focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]">
                    <span className="ec-wide ec-row-title text-[clamp(2.25rem,8vw,7.5rem)] uppercase">{NAMES[t.id] ?? t.name}</span>
                    <span className="max-w-48 text-right text-[var(--color-neutral)] max-md:hidden">{t.about}</span>
                  </button>
                  <span className="ec-peek canvas-surface absolute right-[18%] top-1/2 z-10 h-56 w-80 -translate-y-1/2 rounded-2xl bg-[var(--color-card)] p-4 shadow-[var(--shadow-popover)] max-lg:hidden">
                    <img src={t.image} alt="" className="size-full object-contain" />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div aria-hidden="true" className="overflow-hidden py-16">
          {bands.map((words, row) => (
            <div key={row} className={`${row ? '-mt-3 rotate-2 bg-[var(--color-accent)] text-[var(--primary-foreground)]' : '-rotate-2 border-y border-[var(--color-rule)]'} relative -mx-10 overflow-hidden py-4`}>
              <div className="ec-tape" style={row ? { animationDirection: 'reverse' } : undefined}>
                {[0, 1].map((copy) => (
                  <span key={copy} className="flex">
                    {[...words, ...words].map((w, i) => <span key={i} className={`ec-wide whitespace-nowrap px-6 text-4xl sm:text-5xl uppercase ${row ? '' : 'ec-outline'}`}>{w}</span>)}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <section id="tools" className="px-5 sm:px-10 py-28">
          <div className="mx-auto max-w-[96rem]">
            <h2 className="ec-wide text-[clamp(2.5rem,7vw,6rem)] uppercase">Seventeen tools</h2>
            <p className="ec-label mt-4">grab one and throw it</p>
            <div className="mt-8 overflow-hidden rounded-3xl border border-[var(--color-rule)] bg-[var(--color-card)]">
              <BallPit labels={TOOLS} />
            </div>
          </div>
        </section>

        <section aria-labelledby="how" className="px-5 sm:px-10 py-24">
          <div className="mx-auto max-w-[96rem]">
            <h2 id="how" className="sr-only">How it works</h2>
            <ol className="grid gap-10 md:grid-cols-3">
              {steps.map(([title, detail]) => (
                <li key={title} className="border-t-2 border-[var(--color-accent)] pt-6">
                  <h3 className="ec-wide text-3xl uppercase">{title}</h3>
                  <p className="mt-4 max-w-sm text-lg text-[var(--color-neutral)]">{detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="faq" className="px-5 sm:px-10 py-24">
          <div className="mx-auto max-w-4xl">
            <h2 id="faq" className="ec-label mb-4">Questions</h2>
            {questions.map(([q, a]) => (
              <details key={q} className="group border-b border-[var(--color-rule)]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-xl font-semibold focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]">
                  {q}
                  <Plus className="size-5 shrink-0 text-[var(--color-accent)] transition-transform group-open:rotate-45" />
                </summary>
                <p className="pb-6 text-lg text-[var(--color-neutral)]">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="px-5 sm:px-10 py-32 text-center">
          <h2 className="ec-wide text-[clamp(3rem,11vw,11rem)] uppercase">Start drawing<span className="text-[var(--color-accent)]">.</span></h2>
          <Link to="/draw" className="btn btn-lg btn-primary mt-10 !rounded-full !px-10">Open a blank board</Link>
        </section>
    </Site>
  );
}
