# Getting content in and out of the board

## Intent
Make the board more useful day to day by removing the friction of moving content in and out
(my reading of "add more features"; approved with the proposal).

## Goals
- Paste from anywhere: a screenshot becomes an image, copied text becomes a text box.
  Copying and pasting shapes inside the app keeps working.
- Drop an image or a saved JSON file onto the board.
- Open JSON: adds the shapes to the current board, overwrites nothing, one undo removes them.
- PNG export of the whole board (default), the selection, or the current view.

## Non-goals
SVG export, link sharing, live collaboration.

## Constraints
Static client app. No new dependencies. A file or clipboard is untrusted input: validate it,
and never load a remote image from it.

## Approaches
1. Browser `copy`/`paste`/drag events, shapes carried as JSON text on the system clipboard.
   No permissions prompt, works between tabs. **Picked.**
2. Async Clipboard API for reading too. Needs a permission prompt; support is uneven.
3. Keep the in-app clipboard and guess whether the system one is newer. Cannot be done reliably.

## Left to the builder
Where the Open button sits, wording of messages, export size limits.
