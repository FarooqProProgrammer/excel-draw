import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Plus, Search } from 'lucide-react';
import { useSession } from '../auth/session';
import { useStores } from '../auth/useStores';
import { AccountButton } from '../components/AccountButton';
import { DrawingCard } from '../components/DrawingCard';
import { Status } from '../components/Status';
import { ThemeToggle } from '../components/ThemeToggle';
import { importGuestDrawings } from '../storage/importGuest';
import { loadDrawing } from '../storage/loadDrawing';
import { newDrawing } from '../storage/newDrawing';
import type { Drawing } from '../storage/types';

type Item = Drawing & { unsynced: boolean };

export function Dashboard() {
  const { isLoaded, userId } = useSession();
  const { store, backup, guest } = useStores();
  const navigate = useNavigate();
  const [items, setItems] = useState<Item[] | null>(null);
  const [guestCount, setGuestCount] = useState(0);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const byId = new Map<string, Item>();
    try {
      for (const d of await store.list()) byId.set(d.id, { ...d, unsynced: false });
    } catch (e) {
      console.error('List failed', e);
      setError('Could not load your drawings. Check your connection and reload.');
    }
    for (const d of (await backup?.list()) ?? []) {
      const saved = byId.get(d.id);
      if (!saved || d.updatedAt > saved.updatedAt) byId.set(d.id, { ...d, unsynced: true });
    }
    setItems([...byId.values()].sort((a, b) => b.updatedAt - a.updatedAt));
    setGuestCount(userId ? (await guest.list()).length : 0);
  }, [store, backup, guest, userId]);

  useEffect(() => {
    if (isLoaded) void refresh();
  }, [isLoaded, refresh]);

  /** Run a change, report a failure, then show what is really stored. */
  async function act(what: string, change: () => Promise<unknown>) {
    setError(null);
    try {
      await change();
    } catch (e) {
      console.error(e);
      setError(`Could not ${what}. Try again.`);
    }
    await refresh();
  }

  async function full(id: string): Promise<Drawing> {
    const found = await loadDrawing(id, store, backup);
    if (!found) throw new Error('not found');
    return found.drawing;
  }

  const create = () =>
    act('create a drawing', async () => {
      const d = newDrawing();
      await store.save(d);
      navigate(`/draw/${d.id}`);
    });

  if (!isLoaded || !items) return <Status title="Loading your drawings…" />;

  const shown = items.filter((d) => d.title.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="h-dvh overflow-y-auto">
      <header className="max-w-5xl mx-auto flex items-center justify-between p-4">
        <Link to="/" className="font-semibold tracking-tight">ExcelDraw</Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <AccountButton />
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-3 py-6">
          <h1 className="text-2xl font-semibold tracking-tight">Your drawings</h1>
          <div className="flex items-center gap-2 max-sm:w-full">
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-card)] max-sm:flex-1">
              <Search className="w-4 h-4 text-[var(--color-muted)]" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by title" aria-label="Search by title" className="bg-transparent outline-none text-sm w-full" />
            </label>
            <button onClick={create} className="flex items-center gap-1.5 px-4 py-2 rounded-xl hallmark-btn-primary text-sm font-semibold">
              <Plus className="w-4 h-4" /> New
            </button>
          </div>
        </div>

        {!userId && <p className="mb-4 text-sm text-[var(--color-neutral)]">These drawings are saved in this browser only. <Link to="/sign-in" className="underline text-[var(--color-accent)]">Sign in</Link> to keep them in your account.</p>}
        {error && <p role="alert" className="mb-4 p-3 rounded-xl text-sm bg-[var(--color-danger-bg)] text-[var(--color-danger)]">{error}</p>}
        {guestCount > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[var(--color-rule)] bg-[var(--color-card)] text-sm">
            <span>{guestCount === 1 ? '1 drawing' : `${guestCount} drawings`} in this browser {guestCount === 1 ? 'is' : 'are'} not in your account.</span>
            <button
              onClick={() => act('import every drawing', async () => {
                const { failed } = await importGuestDrawings(guest, store);
                if (failed) throw new Error(`${failed} failed to import`);
              })}
              className="px-3 py-1.5 rounded-lg hallmark-btn-primary font-semibold"
            >
              Import
            </button>
          </div>
        )}

        {shown.length === 0 ? (
          <p className="py-20 text-center text-sm text-[var(--color-neutral)]">{items.length ? 'No drawing has that title.' : 'Nothing here yet. Press New to start one.'}</p>
        ) : (
          <ul className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((d) => (
              <DrawingCard
                key={d.id}
                drawing={d}
                unsynced={d.unsynced}
                onRename={() => {
                  const title = window.prompt('New name', d.title)?.trim();
                  if (title) void act('rename it', async () => store.save({ ...(await full(d.id)), title, updatedAt: Date.now() }));
                }}
                onDuplicate={() => void act('duplicate it', async () => store.save(newDrawing({ ...(await full(d.id)), title: `${d.title} (copy)` })))}
                onDelete={() => {
                  if (window.confirm(`Delete "${d.title}"? This cannot be undone.`)) {
                    void act('delete it', async () => {
                      await store.remove(d.id);
                      await backup?.remove(d.id);
                    });
                  }
                }}
              />
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
