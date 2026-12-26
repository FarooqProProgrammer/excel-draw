import { Link } from 'react-router';

export function Wordmark({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="link !no-underline !text-[var(--color-ink)] text-lg font-extrabold tracking-tight">
      ExcelDraw
    </Link>
  );
}
