import type { DrawingStore } from './types';

/** Upload guest drawings, removing each local copy only after its upload succeeds. */
export async function importGuestDrawings(
  from: DrawingStore,
  to: DrawingStore,
): Promise<{ imported: number; failed: number }> {
  let imported = 0;
  let failed = 0;
  for (const drawing of await from.list()) {
    try {
      await to.save(drawing);
      await from.remove(drawing.id);
      imported++;
    } catch {
      failed++;
    }
  }
  return { imported, failed };
}
