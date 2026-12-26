import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Check } from 'lucide-react';
import { Site } from '../components/landing/Site';

type Block = [heading: string, body: string];

function Page({ title, heading, lead, children }: { title: string; heading: string; lead: string; children?: ReactNode }) {
  return (
    <Site title={title}>
      <div className="mx-auto max-w-5xl px-5 sm:px-10 pt-36 pb-24">
        <h1 className="ec-wide text-[clamp(2.75rem,8vw,6rem)] uppercase">{heading}</h1>
        <p className="mt-6 max-w-2xl text-xl text-[var(--color-neutral)]">{lead}</p>
        <div className="mt-16">{children}</div>
      </div>
    </Site>
  );
}

function Blocks({ items }: { items: Block[] }) {
  return (
    <div>
      {items.map(([heading, body]) => (
        <section key={heading} className="grid gap-3 border-t border-[var(--color-rule)] py-8 md:grid-cols-[1fr_2fr]">
          <h2 className="text-xl font-bold">{heading}</h2>
          <p className="text-lg text-[var(--color-neutral)]">{body}</p>
        </section>
      ))}
    </div>
  );
}

const startButton = <Link to="/draw" className="btn btn-lg btn-primary mt-12 !rounded-full !px-8">Start drawing</Link>;

export function Features() {
  return (
    <Page title="Features" heading="Features" lead="What you can do on an Plotnook board today.">
      <Blocks items={[
        ['Draw', 'Rectangles, circles, diamonds, triangles, hexagons, parallelograms, stars, lines, arrows, pencil and highlighter, each on its own key.'],
        ['Write', 'Text and sticky notes with headings, bullets, numbers and checklists, in sans, hand, mono or serif letters.'],
        ['Arrange', 'Group, lock, reorder, align and space shapes evenly. Snap to a grid when you want tidy positions.'],
        ['Find your way', 'Search the text on a board, jump around with the minimap, and undo or redo as you go.'],
        ['Present', 'Put frames around parts of the board and step through them. A laser pointer and a countdown timer help in a session.'],
        ['Start from a template', 'Kanban, flowchart, retro board, mind map and wireframe.'],
        ['Keep and share', 'Autosave, a PNG export at 1x, 2x or 3x, and a JSON file of the whole drawing.'],
      ]} />
      {startButton}
    </Page>
  );
}

const INCLUDED = ['Every drawing tool', 'All five templates', 'PNG and JSON export', 'Autosave to your account', 'Open your drawings on any device', 'Only your account can read them'];

export function Pricing() {
  return (
    <Page title="Pricing" heading="Pricing" lead="There is nothing to pay today, and no payment details are asked for.">
      <section className="max-w-md rounded-3xl border border-[var(--color-rule)] bg-[var(--color-card)] p-8">
        <h2 className="ec-wide text-3xl uppercase">Account</h2>
        <p className="mt-3 text-5xl font-bold">$0</p>
        <ul className="mt-6 space-y-3">
          {INCLUDED.map((point) => (
            <li key={point} className="flex gap-3"><Check className="mt-1 size-4 shrink-0 text-[var(--color-accent)]" />{point}</li>
          ))}
        </ul>
        <Link to="/sign-up" className="btn btn-lg btn-primary mt-8 w-full !rounded-full">Create an account</Link>
      </section>
    </Page>
  );
}

export function Help() {
  return (
    <Page title="Help" heading="Help" lead="Short answers to get you unstuck.">
      <Blocks items={[
        ['Make your first drawing', 'Sign in, choose a blank board, pick a tool from the toolbar, then drag on the board. Double-click a note or text to edit it.'],
        ['Move around', 'Press H and drag to pan, use the zoom buttons, or choose Fit drawing on screen to see everything.'],
        ['See every shortcut', 'Open the keyboard button in the editor for the full list.'],
        ['Present a board', 'Press F to draw a frame around each part, then choose the play button at the top.'],
        ['A drawing says it is not saved', 'Check your connection and choose Retry in the top bar. A copy stays in your browser until the change reaches your account.'],
        ['Drawings made before accounts were required', 'They are still in the browser you used. Sign in there and choose Import. Clearing the site data removes them.'],
      ]} />
      {startButton}
    </Page>
  );
}

export function About() {
  return (
    <Page title="About" heading="About" lead="Plotnook is a browser whiteboard for working ideas out before you build them.">
      <Blocks items={[
        ['What it is for', 'Flowcharts, retros, mind maps, rough screens and the half-formed plan that is easier to draw than to write.'],
        ['How it works', 'Sign in, open a board and draw. Your drawings are saved to your account and follow you across devices.'],
        ['What it does not do yet', 'There are no share links and no live editing with other people.'],
      ]} />
      {startButton}
    </Page>
  );
}

export function NotFound() {
  return (
    <Page title="Page not found" heading="404" lead="There is no page at this address.">
      <Link to="/" className="btn btn-lg btn-primary !rounded-full !px-8">Go to the home page</Link>
    </Page>
  );
}
