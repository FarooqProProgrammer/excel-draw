import { Link } from 'react-router';
import { AccountButton } from '../components/AccountButton';
import { ThemeToggle } from '../components/ThemeToggle';

const points = [
  ['Start straight away', 'Draw without an account. Your work stays in this browser.'],
  ['Keep it with you', 'Sign in and your drawings follow you to any device.'],
  ['Private to you', 'Only your account can open the drawings you save to it.'],
];

export function Landing() {
  return (
    <div className="min-h-dvh flex flex-col">
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between p-4">
        <span className="font-semibold tracking-tight">ExcelDraw</span>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <AccountButton />
        </div>
      </header>
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-16 sm:py-28">
        <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight max-w-2xl">Think it through on a clear canvas.</h1>
        <p className="mt-5 max-w-xl text-[var(--color-neutral)]">Shapes, arrows, notes and freehand ink for quick diagrams and rough ideas.</p>
        <div className="mt-8 flex flex-wrap gap-3 text-sm font-semibold">
          <Link to="/draw" className="px-5 py-3 rounded-xl hallmark-btn-primary">Start drawing</Link>
          <Link to="/dashboard" className="px-5 py-3 rounded-xl border border-[var(--color-rule)] hallmark-btn-subtle">Your drawings</Link>
        </div>
        <dl className="mt-24 grid gap-8 sm:grid-cols-3 border-t border-[var(--color-rule)] pt-8">
          {points.map(([term, text]) => (
            <div key={term}>
              <dt className="font-semibold text-sm">{term}</dt>
              <dd className="mt-1 text-sm text-[var(--color-neutral)]">{text}</dd>
            </div>
          ))}
        </dl>
      </main>
    </div>
  );
}
