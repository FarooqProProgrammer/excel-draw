# ExcelDraw Redesign with Clerk and Supabase Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign ExcelDraw, with Clerk sign-in and Supabase storage.

**Architecture:** Static React app. The browser calls Supabase with the Clerk session token; row level security enforces ownership. Guests use browser storage behind the same store interface.

**Tech Stack:** Vite, React 19, TypeScript, Tailwind 4, Konva, `@clerk/react`, `@supabase/supabase-js`, `react-router`, Vitest, PGlite (tests of the SQL).

**Spec:** docs/superpowers/specs/2026-12-26-redesign-clerk-supabase-design.md

## Global Constraints
- Static client app; only publishable keys in the client (`VITE_CLERK_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`).
- Keep the Konva drawing tools and PNG and file export.
- No link sharing, collaboration, Google Drive or Firestore data migration.
- Calm neutral look, one accent colour, light and dark, usable at 375px width.

## Review Focus
1. Save fails (offline, expired token): status says not saved, browser copy kept. (Task 4)
2. Edit then switch drawing before the autosave delay ends: the edit lands in the right drawing. (Task 4)
3. Import fails part way: only uploaded drawings are removed locally; retry makes no duplicates. (Task 3)
4. `/draw/:id` for a missing or someone else's drawing: "not found", never a blank canvas that saves over it. (Task 4)
5. Corrupt or full browser storage: app still opens and reports the failure. (Task 2)

---

### Task 1: Database schema and ownership rules
**Files:** Create `supabase/migrations/0001_drawings.sql`, `tests/rls.test.ts`; Modify `package.json` (add `vitest`, `@electric-sql/pglite`, script `test`).
**Produces:** table `public.drawings(id uuid pk default gen_random_uuid(), user_id text not null default (auth.jwt()->>'sub'), title text not null default 'Untitled Sketch', elements jsonb not null default '[]', thumbnail text, created_at timestamptz, updated_at timestamptz)`.
- [ ] Write failing tests (PGlite with a stub `auth.jwt()` and an `authenticated` role): `owner reads own row` (1 row); `other user cannot read, update or delete` (0 rows affected); `insert with another user_id is rejected`; `anon sees nothing`.
- [ ] Run `pnpm test`; expect FAIL (migration missing).
- [ ] Write the migration: RLS enabled, one policy per operation on `user_id = auth.jwt()->>'sub'`, index `(user_id, updated_at desc)`.
- [ ] `pnpm test` passes. Commit.

### Task 2: Store interface and guest store
**Files:** Create `src/storage/types.ts`, `src/storage/localStore.ts`, `tests/localStore.test.ts`.
**Produces:**
`interface Drawing { id: string; title: string; elements: CanvasElement[]; thumbnail: string | null; createdAt: number; updatedAt: number }`
`interface DrawingStore { list(): Promise<Drawing[]>; get(id: string): Promise<Drawing | null>; save(d: Drawing): Promise<void>; remove(id: string): Promise<void> }`
`createLocalStore(storage: Storage): DrawingStore` (ids from `crypto.randomUUID()`; reads the old `exceldraw_index` / `exceldraw_drawing_*` keys, giving non-uuid ids a new uuid).
- [ ] Failing tests: save then get round-trips; list is newest first; remove deletes; corrupt JSON gives `[]`/`null`; quota error makes `save` reject; a legacy `drawing_abc_1` entry is listed with a uuid id.
- [ ] Implement, `pnpm test` passes, commit.

### Task 3: Supabase store and guest import
**Files:** Create `src/storage/supabaseStore.ts`, `src/storage/importGuest.ts`, `tests/importGuest.test.ts`.
**Consumes:** `DrawingStore`.
**Produces:** `createSupabaseStore(getToken: () => Promise<string | null>): DrawingStore` (client `accessToken` option; `save` upserts on `id`; errors reject); `importGuestDrawings(from: DrawingStore, to: DrawingStore): Promise<{ imported: number; failed: number }>`.
- [ ] Failing tests: all succeed empties `from`; second of three fails gives `{imported: 2, failed: 1}` and only that one stays; rerun imports it once, no duplicates.
- [ ] Implement, `pnpm test` passes, commit.

### Task 4: Autosave, routes and sign-in
**Files:** Create `src/storage/autosave.ts`, `tests/autosave.test.ts`, `src/routes/{Landing,SignInPage,SignUpPage,Editor}.tsx`, `.env.example`; Modify `src/main.tsx`, `src/App.tsx` (logic moves into `Editor.tsx`), `firebase.json` (SPA rewrite); Delete `src/config/firebase.ts`, `src/services/*`, `AuthModal.tsx`, `GoogleDriveModal.tsx`, `MyDrawingsModal.tsx`, `firestore.rules`, `.firebaserc` entries only used by Firestore; drop `firebase` and `@excalidraw/excalidraw`.
**Produces:** `createAutosave(store, delayMs, onStatus: (s: 'saving'|'saved'|'error') => void): { schedule(d: Drawing): void; flush(): Promise<void> }`; a failed save also writes the browser copy.
- [ ] Failing tests with fake timers: debounced to one save; `flush` saves pending drawing A before B is scheduled; rejection gives `'error'`, never `'saved'`.
- [ ] Implement routes `/`, `/sign-in`, `/sign-up`, `/dashboard`, `/draw`, `/draw/:id`; unknown id renders "Drawing not found"; missing env values render a setup message.
- [ ] `pnpm test && pnpm build` pass, commit.

### Task 5: Dashboard
**Files:** Create `src/routes/Dashboard.tsx`, `src/components/DrawingCard.tsx`, `src/storage/thumbnail.ts`.
**Produces:** `makeThumbnail(stage: Konva.Stage): string` (JPEG data URL, max 320px wide), set by the editor before each save.
- [ ] Build thumbnails, search by title, new, rename, duplicate, delete with confirmation, empty and error states, guest-import prompt.
- [ ] `pnpm build` passes; check with a browser screenshot, commit.

### Task 6: Visual redesign and phones
**Files:** Modify `tokens.css`, `src/index.css`, every component in `src/components/` still in use, the route files.
- [ ] New neutral palette with one accent, light and dark (follows system, with a toggle); slimmer toolbar and side panel; panel becomes a bottom sheet under 640px.
- [ ] Screenshots of each page, light and dark, at 1440px and 375px; `pnpm build && pnpm lint` pass, commit.

### Task 7: Connect real services
- [ ] Create the Clerk application; enable its Supabase integration.
- [ ] Apply the migration to the chosen Supabase project; add Clerk as third-party auth there; write `.env.local`.
- [ ] With two real accounts, confirm sign-in, save, reload, and that neither sees the other's drawings.
