import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Status } from '../components/Status';
import { useSession } from './session';

/** Shows a page to signed-in people only; others sign in and come back. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isLoaded, userId } = useSession();
  const { pathname, search } = useLocation();
  if (!isLoaded) return <Status title="Loading…" />;
  if (!userId) return <Navigate to={`/sign-in?redirect_url=${encodeURIComponent(pathname + search)}`} replace />;
  return children;
}
