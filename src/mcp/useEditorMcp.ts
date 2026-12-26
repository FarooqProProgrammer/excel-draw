import { useEffect, type RefObject } from 'react';
import type Konva from 'konva';
import { align, cloneElements, distribute, reorder } from '../lib/arrange';
import { boundsOf, fitViewport } from '../lib/board';
import type { CanvasElement, CanvasViewport } from '../types/canvas';
import { register } from './bridge';
import { buildLabelled, connector, patchElement, type ElementSpec } from './ops';

interface Editor {
  id: string;
  title: string;
  setTitle: (title: string) => void;
  elements: CanvasElement[];
  selectedIds: string[];
  setSelectedIds: (ids: string[]) => void;
  change: (next: (prev: CanvasElement[]) => CanvasElement[]) => void;
  setViewport: (viewport: CanvasViewport | ((prev: CanvasViewport) => CanvasViewport)) => void;
  undo: () => void;
  redo: () => void;
  present: (on: boolean) => void;
  stageRef: RefObject<Konva.Stage | null>;
}

/** Commands for the open drawing. */
export function useEditorMcp(editor: Editor) {
  // Registered after every render so that commands see current state.
  useEffect(() => {
    const { elements, change } = editor;

    function pick(ids: string[]) {
      const missing = ids.filter((id) => !elements.some((el) => el.id === id));
      if (missing.length) throw new Error(`No element with id: ${missing.join(', ')}`);
      return elements.filter((el) => ids.includes(el.id));
    }
    const unlocked = (ids: string[]) => new Set(pick(ids).filter((el) => !el.locked).map((el) => el.id));

    function add(added: CanvasElement[]) {
      // Frames go behind everything else.
      change((prev) => [...added.filter((el) => el.type === 'frame'), ...prev, ...added.filter((el) => el.type !== 'frame')]);
      return { ids: added.map((el) => el.id) };
    }

    return register('editor', {
      get_drawing: () => ({
        id: editor.id,
        title: editor.title,
        selectedIds: editor.selectedIds,
        // Image data is left out: it can be megabytes.
        elements: elements.map((el) => (el.src ? { ...el, src: '(image data)' } : el)),
      }),
      rename_drawing: ({ title }) => editor.setTitle(title),
      add_elements: ({ elements: specs }: { elements: ElementSpec[] }) => {
        const built = specs.map(buildLabelled);
        add(built.flat());
        // One id per requested element, in order.
        return { ids: built.map(([el]) => el.id), labelIds: built.flatMap(([, label]) => label?.id ?? []) };
      },
      connect_elements: ({ fromId, toId }) => {
        const [from] = pick([fromId]);
        const [to] = pick([toId]);
        return add([connector(from, to)]);
      },
      update_elements: ({ elements: specs }: { elements: (ElementSpec & { id: string })[] }) => {
        const ids = unlocked(specs.map((s) => s.id));
        change((prev) => {
          // Labels travel with their shape.
          const shifts = new Map<string, { dx: number; dy: number }>();
          const next = prev.map((el) => {
            if (!ids.has(el.id)) return el;
            const moved = patchElement(el, specs.find((s) => s.id === el.id)!);
            if (el.type !== 'text' && el.groupId?.startsWith('lbl_')) {
              shifts.set(el.groupId, {
                dx: moved.x - el.x + ((moved.width ?? 0) - (el.width ?? 0)) / 2,
                dy: moved.y - el.y + ((moved.height ?? 0) - (el.height ?? 0)) / 2,
              });
            }
            return moved;
          });
          return next.map((el) => {
            const shift = el.type === 'text' && !ids.has(el.id) ? shifts.get(el.groupId ?? '') : undefined;
            return shift ? { ...el, x: el.x + shift.dx, y: el.y + shift.dy } : el;
          });
        });
        return { updated: ids.size };
      },
      delete_elements: ({ ids }) => {
        const gone = unlocked(ids);
        const labelled = new Set(elements.filter((el) => gone.has(el.id) && el.groupId?.startsWith('lbl_')).map((el) => el.groupId));
        for (const el of elements) if (el.type === 'text' && labelled.has(el.groupId)) gone.add(el.id);
        change((prev) => prev.filter((el) => !gone.has(el.id)));
        editor.setSelectedIds([]);
        return { deleted: gone.size };
      },
      clear_drawing: () => change((prev) => prev.filter((el) => el.locked)),
      duplicate_elements: ({ ids }) => add(cloneElements(pick(ids))),
      group_elements: ({ ids }) => {
        pick(ids);
        const groupId = `grp_${crypto.randomUUID()}`;
        change((prev) => prev.map((el) => (ids.includes(el.id) ? { ...el, groupId } : el)));
        return { groupId };
      },
      ungroup_elements: ({ ids }) => {
        const groups = new Set(pick(ids).map((el) => el.groupId).filter(Boolean));
        change((prev) => prev.map((el) => (groups.has(el.groupId) ? { ...el, groupId: undefined } : el)));
      },
      lock_elements: ({ ids, locked }) => {
        pick(ids);
        change((prev) => prev.map((el) => (ids.includes(el.id) ? { ...el, locked: locked || undefined } : el)));
      },
      order_elements: ({ ids, to }) => change((prev) => reorder(prev, ids, to)),
      align_elements: ({ ids, to }) => change((prev) => align(prev, ids, to)),
      distribute_elements: ({ ids, axis }) => change((prev) => distribute(prev, ids, axis)),
      select_elements: ({ ids }) => {
        pick(ids);
        editor.setSelectedIds(ids);
      },
      undo: editor.undo,
      redo: editor.redo,
      set_view: ({ fit, zoom, x, y }) => {
        if (fit) return editor.setViewport(fitViewport(elements, window.innerWidth, window.innerHeight));
        editor.setViewport((prev) => {
          const scale = zoom ?? prev.scale;
          return {
            scale,
            x: x === undefined ? prev.x : window.innerWidth / 2 - x * scale,
            y: y === undefined ? prev.y : window.innerHeight / 2 - y * scale,
          };
        });
      },
      present: ({ on }) => editor.present(on),
      export_drawing: async ({ format, scale = 2 }) => {
        if (format === 'json') return { title: editor.title, data: JSON.stringify({ title: editor.title, elements }, null, 2) };
        const stage = editor.stageRef.current;
        const box = boundsOf(elements);
        if (!stage || !box) throw new Error('The drawing is empty');
        // Selection handles must not end up in the picture.
        editor.setSelectedIds([]);
        await new Promise((resolve) => setTimeout(resolve, 100));
        // The whole drawing with a margin, wherever the view is.
        const view = stage.scaleX();
        const shot = stage.toCanvas({
          x: (box.x - 24) * view + stage.x(),
          y: (box.y - 40) * view + stage.y(),
          width: (box.width + 48) * view,
          height: (box.height + 64) * view,
          pixelRatio: scale / view,
        });
        // White paper behind it, so dark ink shows in any viewer.
        const paper = document.createElement('canvas');
        paper.width = shot.width;
        paper.height = shot.height;
        const context = paper.getContext('2d')!;
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, paper.width, paper.height);
        context.drawImage(shot, 0, 0);
        return { title: editor.title, data: paper.toDataURL('image/png') };
      },
    });
  });
}
