import { useEffect, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { AccountButton } from '../AccountButton';
import { Wordmark } from '../Wordmark';
import { Cursor } from './Cursor';
import '../../routes/landing.css';

const PAGES = [['/features', 'Features'], ['/pricing', 'Pricing'], ['/help', 'Help'], ['/about', 'About']];

const FOOTER = [
  ['Product', [['/features', 'Features'], ['/pricing', 'Pricing'], ['/draw', 'Start drawing'], ['/dashboard', 'Your drawings']]],
  ['Company', [['/about', 'About'], ['/help', 'Help']]],
  ['Account', [['/sign-in', 'Sign in'], ['/sign-up', 'Create account']]],
  ['Legal', [['/privacy', 'Privacy'], ['/terms', 'Terms']]],
] as const;

/** Header and footer shared by every public page. */
export function Site({ title, children }: { title?: string; children: ReactNode }) {
  useEffect(() => {
    document.title = title ? `${title} | Plotnook` : 'Plotnook: a browser whiteboard for diagrams and sketches';
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [title]);

  return (
    <div className="dark ec-landing min-h-dvh flex flex-col">
      <Cursor />
      <header className="absolute inset-x-0 top-0 z-20 flex h-20 items-center justify-between gap-3 px-5 sm:px-10">
        <Wordmark />
        <nav aria-label="Main" className="flex items-center gap-6 text-sm font-medium">
          {PAGES.map(([to, label]) => (
            <NavLink key={to} to={to} className="max-md:hidden hover:text-[var(--color-accent)] aria-[current=page]:text-[var(--color-accent)]">{label}</NavLink>
          ))}
          <AccountButton />
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[var(--color-rule)] px-5 sm:px-10 pt-12">
        <div className="mx-auto grid max-w-[96rem] grid-cols-2 gap-8 sm:grid-cols-4">
          {FOOTER.map(([group, links]) => (
            <nav key={group} aria-label={group}>
              <h2 className="ec-label mb-3">{group}</h2>
              <ul className="space-y-2 text-sm">
                {links.map(([to, label]) => (
                  <li key={to}><Link to={to} className="hover:text-[var(--color-accent)]">{label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p aria-hidden="true" className="ec-wide ec-name ec-outline mt-10 whitespace-nowrap pb-4 text-center text-[12.5vw] uppercase">
          {[...'Plotnook'].map((c, i) => <span key={i} className="ec-letter">{c}</span>)}
        </p>
      </footer>
    </div>
  );
}
