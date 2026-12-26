import { Link } from 'react-router';

export function Wordmark({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="link !no-underline !text-[var(--color-ink)] text-xl font-bold tracking-tight">
      Plotnook
    </Link>
  );
}
