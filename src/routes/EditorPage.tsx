import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useSession } from '../auth/session';
import { useStores } from '../auth/useStores';
import { Status } from '../components/Status';
import { loadDrawing } from '../storage/loadDrawing';
import { openLatest } from '../storage/openLatest';
import type { Drawing } from '../storage/types';
import { Editor } from './Editor';

type State = 'loading' | 'missing' | 'failed' | { drawing: Drawing; unsynced: boolean };

/** `/draw` opens the latest browser drawing; `/draw/:id` opens one drawing. */
export function EditorPage() {
  const { id } = useParams();
  const { isLoaded, userId } = useSession();
  const { store, backup } = useStores();
  const navigate = useNavigate();
  const [state, setState] = useState<State>('loading');

  useEffect(() => {
    if (!isLoaded) return;
    let stale = false;
    setState('loading');
    (async () => {
      if (!id) {
        if (userId) return navigate('/dashboard', { replace: true });
        const latest = await openLatest(store);
        if (!stale) navigate(`/draw/${latest.id}`, { replace: true });
        return;
      }
      const found = await loadDrawing(id, store, backup);
      if (!stale) setState(found ?? 'missing');
    })().catch((error) => {
      console.error('Load failed', error);
      if (!stale) setState('failed');
    });
    return () => {
      stale = true;
    };
  }, [id, isLoaded, userId, store, backup, navigate]);

  if (state === 'loading') return <Status title="Opening drawing…" />;
  if (state === 'missing' || state === 'failed') {
    return (
      <Status title={state === 'missing' ? 'Drawing not found' : 'Could not open this drawing'}>
        <p>{state === 'missing' ? 'It may have been deleted, or it belongs to another account.' : 'Check your connection and reload.'}</p>
        <Link to="/dashboard" className="underline text-[var(--color-accent)]">Back to your drawings</Link>
      </Status>
    );
  }
  if (state.drawing.id !== id) return <Status title="Opening drawing…" />;
  return <Editor key={`${userId}:${id}`} initial={state.drawing} unsynced={state.unsynced} store={store} backup={backup} />;
}
