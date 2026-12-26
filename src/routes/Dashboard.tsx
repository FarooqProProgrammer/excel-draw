import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { FolderOpen, LayoutGrid, List, Plus, Search, SearchX } from 'lucide-react';
import { useSession } from '../auth/session';
import { useStores } from '../auth/useStores';
import { AppSidebar } from '../components/AppSidebar';
import { DrawingCard } from '../components/DrawingCard';
import { DeleteDialog, RenameDialog } from '../components/DrawingDialogs';
import { Alert, AlertAction, AlertDescription } from '../components/ui/alert';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '../components/ui/empty';
import { InputGroup, InputGroupAddon, InputGroupInput } from '../components/ui/input-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '../components/ui/sidebar';
import { Skeleton } from '../components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '../components/ui/toggle-group';
import { boardImage } from '../lib/board';
import { useCreateDrawing } from '../lib/useCreateDrawing';
import { importGuestDrawings } from '../storage/importGuest';
import { loadDrawing } from '../storage/loadDrawing';
import { newDrawing } from '../storage/newDrawing';
import type { Drawing } from '../storage/types';
import { templates } from '../templates';

type Item = Drawing & { unsynced: boolean };
type Dialog = { kind: 'rename' | 'delete'; drawing: Drawing };

const VIEW_KEY = 'exceldraw_view';
const SORTS = { recent: 'Last edited', name: 'Name' };
const previews = templates.map((t) => ({ ...t, image: boardImage(t.build()) }));

export function Dashboard() {
  const { isLoaded, userId } = useSession();
  const { store, backup, guest } = useStores();
  const { create, busy, error: createError } = useCreateDrawing();
  const [params] = useSearchParams();
  const showTemplates = params.get('view') === 'templates';
  const [items, setItems] = useState<Item[] | null>(null);
  const [guestCount, setGuestCount] = useState(0);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'recent' | 'name'>('recent');
  const [list, setList] = useState(() => localStorage.getItem(VIEW_KEY) === 'list');
  const [dialog, setDialog] = useState<Dialog | null>(null);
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

  // Changes made from outside this page, such as through MCP.
  useEffect(() => {
    const reload = () => void refresh();
    window.addEventListener('drawings-changed', reload);
    return () => window.removeEventListener('drawings-changed', reload);
  }, [refresh]);

  /** Run a change, report a failure, then show what is really stored. */
  async function act(what: string, change: () => Promise<unknown>) {
    setDialog(null);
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

  function chooseView(asList: boolean) {
    setList(asList);
    localStorage.setItem(VIEW_KEY, asList ? 'list' : 'grid');
  }

  const shown = (items ?? []).filter((d) => d.title.toLowerCase().includes(query.trim().toLowerCase()));
  if (sort === 'name') shown.sort((a, b) => a.title.localeCompare(b.title));

  const surface = 'relative block aspect-[16/10] bg-[oklch(97%_0_0)] dark:bg-[oklch(90%_0_0)]';
  const tile = 'group block w-full text-left outline-none disabled:opacity-50';
  const frame = 'gap-0 py-0 transition-shadow group-hover:ring-foreground/25 group-focus-visible:ring-3 group-focus-visible:ring-ring/60';

  const starters = (
    <ul className={showTemplates ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3' : 'grid auto-cols-[minmax(9.5rem,1fr)] grid-flow-col gap-3 overflow-x-auto p-px [scrollbar-width:none]'}>
      {!showTemplates && (
        <li>
          <button type="button" className={tile} disabled={busy} onClick={() => void create()}>
            <Card className={frame}>
              <span className="flex aspect-[16/10] items-center justify-center bg-muted/60 text-muted-foreground group-hover:text-foreground">
                <Plus className="size-6" strokeWidth={1.5} />
              </span>
            </Card>
            <span className="mt-2 block text-sm font-medium">Blank board</span>
          </button>
        </li>
      )}
      {previews.map((t) => (
        <li key={t.id}>
          <button type="button" className={tile} disabled={busy} onClick={() => void create(t.name, t.build())} aria-label={`Use the ${t.name} template`}>
            <Card className={frame}>
              <span className={surface}>
                <img src={t.image} alt="" className="absolute inset-0 size-full object-contain p-3" />
              </span>
            </Card>
            <span className="mt-2 block text-sm font-medium">{t.name}</span>
            {showTemplates && <span className="block text-sm text-muted-foreground">{t.about}</span>}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <SidebarProvider>
      <AppSidebar view={showTemplates ? 'templates' : 'drawings'} count={items?.length} busy={busy} onNew={() => void create()} />
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur sm:px-6">
          <SidebarTrigger />
          <h1 className="text-sm font-semibold">{showTemplates ? 'Templates' : userId ? 'Your drawings' : 'Drawings in this browser'}</h1>
          <Button size="lg" className="ml-auto md:hidden" disabled={busy} onClick={() => void create()}>
            <Plus /> New
          </Button>
        </header>

        <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-8 sm:py-8">
          {(error || createError) && (
            <Alert variant="destructive">
              <AlertDescription>{error ?? createError}</AlertDescription>
            </Alert>
          )}

          {showTemplates ? (
            starters
          ) : (
            <>
              {!userId && (
                <Alert>
                  <AlertDescription>These drawings are saved in this browser only.</AlertDescription>
                  <AlertAction className="top-1/2 -translate-y-1/2">
                    <Button size="sm" variant="outline" nativeButton={false} render={<Link to="/sign-in" />}>Sign in to keep them</Button>
                  </AlertAction>
                </Alert>
              )}
              {guestCount > 0 && (
                <Alert>
                  <AlertDescription>{guestCount === 1 ? '1 drawing' : `${guestCount} drawings`} in this browser {guestCount === 1 ? 'is' : 'are'} not in your account.</AlertDescription>
                  <AlertAction className="top-1/2 -translate-y-1/2">
                    <Button
                      size="sm"
                      onClick={() => void act('import every drawing', async () => {
                        const { failed } = await importGuestDrawings(guest, store);
                        if (failed) throw new Error(`${failed} failed to import`);
                      })}
                    >
                      Import
                    </Button>
                  </AlertAction>
                </Alert>
              )}

              <section aria-labelledby="start">
                <h2 id="start" className="mb-3 text-base font-semibold">Start something new</h2>
                {starters}
              </section>

              <section aria-labelledby="recent">
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <h2 id="recent" className="mr-auto text-base font-semibold">All drawings</h2>
                  <InputGroup className="h-9 w-full sm:w-64 max-sm:order-last">
                    <InputGroupAddon><Search /></InputGroupAddon>
                    <InputGroupInput type="search" placeholder="Search by title" aria-label="Search by title" value={query} onChange={(e) => setQuery(e.target.value)} />
                  </InputGroup>
                  <Select items={SORTS} value={sort} onValueChange={(value) => setSort(value as 'recent' | 'name')}>
                    <SelectTrigger aria-label="Sort drawings" className="!h-9 w-36"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(SORTS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <ToggleGroup variant="outline" size="lg" spacing={0} aria-label="Layout" value={[list ? 'list' : 'grid']} onValueChange={(value) => value[0] && chooseView(value[0] === 'list')}>
                    <ToggleGroupItem value="grid" aria-label="Grid"><LayoutGrid /></ToggleGroupItem>
                    <ToggleGroupItem value="list" aria-label="List"><List /></ToggleGroupItem>
                  </ToggleGroup>
                </div>

                {!items ? (
                  <ul aria-label="Loading your drawings" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {[0, 1, 2].map((i) => <li key={i}><Skeleton className="aspect-[4/3] rounded-xl" /></li>)}
                  </ul>
                ) : shown.length === 0 ? (
                  <Empty className="border border-dashed">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">{items.length ? <SearchX /> : <FolderOpen />}</EmptyMedia>
                      <EmptyTitle>{items.length ? 'No drawing has that title' : 'No drawings yet'}</EmptyTitle>
                      {!items.length && <EmptyDescription>Pick a blank board or a template above.</EmptyDescription>}
                    </EmptyHeader>
                    {items.length > 0 && (
                      <EmptyContent>
                        <Button variant="outline" onClick={() => setQuery('')}>Clear search</Button>
                      </EmptyContent>
                    )}
                  </Empty>
                ) : (
                  <ul className={`grid ${list ? 'gap-2' : 'gap-4 sm:grid-cols-2 xl:grid-cols-3'}`}>
                    {shown.map((d) => (
                      <DrawingCard
                        key={d.id}
                        list={list}
                        drawing={d}
                        unsynced={d.unsynced}
                        onRename={() => setDialog({ kind: 'rename', drawing: d })}
                        onDuplicate={() => void act('duplicate it', async () => store.save(newDrawing({ ...(await full(d.id)), title: `${d.title} (copy)` })))}
                        onDelete={() => setDialog({ kind: 'delete', drawing: d })}
                      />
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      </SidebarInset>

      {dialog?.kind === 'rename' && (
        <RenameDialog
          drawing={dialog.drawing}
          onClose={() => setDialog(null)}
          onRename={(title) => void act('rename it', async () => store.save({ ...(await full(dialog.drawing.id)), title, updatedAt: Date.now() }))}
        />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteDialog
          drawing={dialog.drawing}
          onClose={() => setDialog(null)}
          onDelete={() => void act('delete it', async () => {
            await store.remove(dialog.drawing.id);
            await backup?.remove(dialog.drawing.id);
          })}
        />
      )}
    </SidebarProvider>
  );
}
