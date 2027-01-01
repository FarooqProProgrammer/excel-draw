# Import batch Implementation Plan

> **For agentic workers:** use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Paste, drop and open content on the board; export a chosen area as PNG.

**Architecture:** Pure helpers in `src/lib/` (parsing, placement, export sizing), thin event wiring
in `Editor.tsx`, existing Konva stage for PNG.

**Tech Stack:** React 19, TypeScript, Konva, Vitest.

**Spec:** docs/superpowers/specs/2027-01-01-import-batch-design.md

## Global Constraints
- No new dependencies.
- Imported image `src` must start with `data:image/`.
- One user action = one undo step.

## Review Focus
- Paste while typing in a field: the browser's normal paste, no shape added. (Task 2, browser)
- A wrong or hand-edited JSON file: a message, board unchanged. (Task 1)
- A file pointing an image at a remote URL: rejected. (Task 1)
- A very large board: PNG size is capped and the user is told. (Task 3)
- Exporting an empty board: a message, no broken file. (Task 3, browser)

---

### Task 1: Parsing and placement
**Files:** Create `src/lib/importBoard.ts`, test `tests/importBoard.test.ts`
**Produces:** `toClipboard(elements): string`, `parseElements(text): CanvasElement[] | null`,
`centreAt(elements, point): CanvasElement[]`, `textElement(text, point)`,
`imageElement(src, width, height, point)`
- [x] Failing tests: round trip, saved drawing, bad input is `null`, remote `src` is `null`, centring, image capped at 320
- [x] Implement; tests pass; commit

### Task 2: Paste, drop, open
**Files:** Modify `src/routes/Editor.tsx`, `src/components/ExportModal.tsx`
**Consumes:** Task 1
- [x] Replace Ctrl+C / Ctrl+V key handling with `copy` / `paste` events
- [x] Drop handler and "Open a JSON file" button (in the export dialog: the header has no room) sharing one `addFiles(files, point)`; failure message
- [x] Browser check; commit

### Task 3: Export area
**Files:** Create `src/lib/exportImage.ts`, test `tests/exportImage.test.ts`; modify
`src/components/ExportModal.tsx`, `src/routes/Editor.tsx`
**Produces:** `pixelRatio(width, height, wanted): { ratio: number; capped: boolean }` (max side 8192,
max area 16777216), `exportPng(stage, opts): { url: string; capped: boolean } | null`
- [x] Failing tests for `pixelRatio`; implement
- [x] Area choice in the dialog (board default, selection, view)
- [x] Browser check; commit
