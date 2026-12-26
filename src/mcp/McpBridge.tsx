import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useSession } from '../auth/session';
import { useStores } from '../auth/useStores';
import { Button } from '../components/ui/button';
import { boardImage } from '../lib/board';
import { loadDrawing } from '../storage/loadDrawing';
import { newDrawing } from '../storage/newDrawing';
import { templates } from '../templates';
import { toggleTheme } from '../theme';
import { connect, forgetPairing, pairing, register, type Status } from './bridge';

const openId = () => /^\/draw\/([^/]+)/.exec(window.location.pathname)?.[1];

/** Drawing-list commands, plus the notice that this tab is being controlled. */
export function McpBridge() {
  const { isLoaded, userId } = useSession();
  const { store, backup } = useStores();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [status, setStatus] = useState<Status>('off');
  const stop = useRef<() => void>(() => {});

  const changed = () => window.dispatchEvent(new Event('drawings-changed'));
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  function signedIn() {
    if (!userId) throw new Error('Sign in in the paired browser tab first');
  }

  async function find(id: string) {
    signedIn();
    const found = await loadDrawing(id, store, backup);
    if (!found) throw new Error(`No drawing with id ${id}`);
    return found.drawing;
  }

  async function open(id: string) {
    await find(id);
    navigate(`/draw/${id}`);
    for (let i = 0; i < 80; i++) {
      await wait(100);
      if (document.querySelector(`[data-drawing="${id}"]`)) return { id };
    }
    throw new Error('The editor did not open in time');
  }

  useEffect(() => {
    if (!isLoaded) return;
    return register('app', {
      get_status: () => ({ signedIn: Boolean(userId), openDrawingId: openId() ?? null, page: window.location.pathname }),
      list_drawings: async () =>
        (signedIn(), await store.list()).map((d) => ({ id: d.id, title: d.title, updatedAt: new Date(d.updatedAt).toISOString() })),
      create_drawing: async ({ title, template }) => {
        signedIn();
        const chosen = template ? templates.find((t) => t.id === template) : undefined;
        if (template && !chosen) throw new Error(`Unknown template. Use one of: ${templates.map((t) => t.id).join(', ')}`);
        const elements = chosen?.build() ?? [];
        const drawing = newDrawing({ title: title ?? chosen?.name ?? 'Untitled Sketch', elements, thumbnail: elements.length ? boardImage(elements) : null });
        await store.save(drawing);
        changed();
        return open(drawing.id);
      },
      open_drawing: ({ id }) => open(id),
      close_drawing: () => navigate('/dashboard'),
      duplicate_drawing: async ({ id }) => {
        const source = await find(id);
        const copy = newDrawing({ ...source, title: `${source.title} (copy)` });
        await store.save(copy);
        changed();
        return { id: copy.id, title: copy.title };
      },
      delete_drawing: async ({ id }) => {
        await find(id);
        // Leave the editor first, so its autosave cannot write the drawing back.
        if (openId() === id) {
          navigate('/dashboard');
          await wait(2000);
        }
        await store.remove(id);
        await backup?.remove(id);
        changed();
      },
      rename_other_drawing: async ({ id, title }) => {
        await store.save({ ...(await find(id)), title, updatedAt: Date.now() });
        changed();
      },
      list_templates: () => templates.map(({ id, name, about }) => ({ id, name, about })),
      set_theme: ({ theme }) => {
        if (document.documentElement.classList.contains('dark') !== (theme === 'dark')) toggleTheme();
      },
    });
  });

  useEffect(() => {
    if (!isLoaded) return;
    stop.current = connect(setStatus);
    return () => stop.current();
  }, [isLoaded]);

  if (!pairing || status === 'off') return null;
  return (
    <div
      role="status"
      className={`fixed z-50 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full border bg-popover py-1 pl-3 pr-1 text-xs font-medium shadow-md ${pathname.startsWith('/draw') ? 'top-16' : 'bottom-3'}`}
    >
      <span className={`size-2 rounded-full ${status === 'connected' ? 'bg-[var(--color-success)]' : 'bg-muted-foreground'}`} />
      {status === 'connected' ? 'Controlled by MCP' : 'Waiting for the MCP server'}
      <Button
        size="xs"
        variant="ghost"
        onClick={() => {
          stop.current();
          forgetPairing();
          setStatus('off');
        }}
      >
        Disconnect
      </Button>
    </div>
  );
}
