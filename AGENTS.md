# ExcelDraw

## Project Rules
- Static client app: Vite, React 19, TypeScript, Konva. Clerk sign-in and Supabase storage are optional; without `.env` the app runs in guest mode at `/draw`.
- Use pnpm. Checks: `pnpm test`, `pnpm build`, `pnpm exec oxlint src tests`.
- Pure logic goes in `src/lib/` with tests in `tests/` (Vitest, no DOM). Check canvas and event behaviour in a real browser.
- Files and clipboard text are untrusted: read them only through `parseElements` (`src/lib/importBoard.ts`). Images must be `data:image/` URLs.
- Add a new `CanvasElement` property to the lists in `src/lib/importBoard.ts`, or it is lost when a file is opened.
- Never put secrets in code, committed config or logs.

## Learnings
- `pnpm lint` fails on files under `.agents/`, so lint `src` and `tests` only.
- The editor header is already full: it overflows at 320, 640 and 768 px wide. Put new actions elsewhere.
- Guest drawings live in `localStorage` under `exceldraw_drawing_<id>`, saved 1.5 s after a change.
- Calling `preventDefault` on Ctrl+C or Ctrl+V keydown stops the browser's `copy` and `paste` events.
