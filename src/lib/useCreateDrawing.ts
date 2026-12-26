import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useSession } from '../auth/session';
import { useStores } from '../auth/useStores';
import { newDrawing } from '../storage/newDrawing';
import type { CanvasElement } from '../types/canvas';
import { boardImage } from './board';

/** Saves a new drawing, blank or from given elements, then opens it. */
export function useCreateDrawing() {
  const { isLoaded, userId } = useSession();
  const { store } = useStores();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create(title?: string, elements?: CanvasElement[]) {
    if (!userId) return navigate('/sign-up');
    setBusy(true);
    setError(null);
    try {
      const drawing = newDrawing(
        elements && { title, elements, thumbnail: boardImage(elements) },
      );
      await store.save(drawing);
      navigate(`/draw/${drawing.id}`);
    } catch (e) {
      console.error('Create failed', e);
      setError('Could not create the drawing. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return { create, busy: busy || !isLoaded, error };
}
