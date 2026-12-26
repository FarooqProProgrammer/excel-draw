# ExcelDraw redesign with Clerk auth and Supabase storage

## Intent
Turn the single-screen app into a product people can sign up for and trust with their drawings
(my reading of the request; approved with the design).

## Goals
- Complete visual redesign: calm, neutral, one accent colour, light and dark, more canvas.
- Pages: landing, sign-in, sign-up, dashboard (thumbnails, search, rename, duplicate, delete), editor.
- Works on phones.
- Clerk for sign-in; Supabase for drawings; each user can only see and change their own.
- Guests draw without an account (browser storage); signing in offers to import those drawings.

## Non-goals
Link sharing, live collaboration, Google Drive, migrating Firestore data.

## Constraints
- Stay a static Vite + React 19 + TypeScript client app (existing Firebase Hosting config still works for hosting).
- Keep the Konva drawing engine and its tools. PNG and file export stay.
- Only publishable keys in the client. Access control is Postgres row level security.

## Approaches
1. Client talks to Supabase directly with the Clerk session token (Clerk as Supabase third-party
   auth), RLS on the token's `sub`. No server to run. **Picked.**
2. A server API between client and database. More control, but new infrastructure to host.
3. Clerk webhooks copying users into Supabase. Only needed for user-to-user features, which are non-goals.

## The how
- Routes: `/`, `/sign-in`, `/sign-up`, `/dashboard`, `/draw` (guest), `/draw/:id` (signed in). SPA rewrite in hosting config.
- Table `drawings`: id, user_id (default `auth.jwt()->>'sub'`), title, elements jsonb, thumbnail, created_at, updated_at.
  RLS for select, insert, update, delete: `user_id = auth.jwt()->>'sub'`. Schema kept in `supabase/migrations/`.
- One storage interface with a browser implementation (guest) and a Supabase implementation (signed in).
- Autosave is debounced; a failed save is shown and the browser copy is kept. Never report saved when it was not.
- Import copies guest drawings to the account and removes each local copy only after its upload succeeds.
- Remove Firebase auth, Firestore, Storage, Analytics, Google Drive code and the unused Excalidraw dependency.

## Left to the builder
Exact palette, type, layout details, library choice for routing.
