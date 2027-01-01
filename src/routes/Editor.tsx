import { useState, useEffect, useRef, useCallback } from 'react';
import type Konva from 'konva';
import { KonvaCanvas } from '../components/KonvaCanvas';
import { BoardTools, FindBar, Minimap, Presentation } from '../components/BoardTools';
import { EditorTopBar } from '../components/EditorTopBar';
import { Toolbar } from '../components/Toolbar';
import { PropertiesPanel } from '../components/PropertiesPanel';
import { BottomControls } from '../components/BottomControls';
import { ExportModal } from '../components/ExportModal';
import { ArrangeControls, dashFor, type LineStyle } from '../components/ArrangeControls';
import { ContextMenu, type MenuItem } from '../components/ContextMenu';
import { align, cloneElements, distribute, reorder } from '../lib/arrange';
import { elementBox, fitViewport } from '../lib/board';
import { centreAt, imageElement, parseElements, textElement, toClipboard, type Point } from '../lib/importBoard';
import { useEditorMcp } from '../mcp/useEditorMcp';
import { createAutosave, type SaveStatus } from '../storage/autosave';
import { makeThumbnail } from '../storage/thumbnail';
import type { Drawing, DrawingStore } from '../storage/types';
import type { CanvasElement, ToolType, CanvasViewport } from '../types/canvas';

function readDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

interface Props {
  initial: Drawing;
  /** True when `initial` is a browser backup that still has to reach the store. */
  unsynced: boolean;
  store: DrawingStore;
  backup?: DrawingStore;
}

export function Editor({ initial, unsynced, store, backup }: Props) {
  const [title, setTitle] = useState<string>(initial.title);
  const [elements, setElements] = useState<CanvasElement[]>(initial.elements);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTool, setActiveTool] = useState<ToolType>('select');

  // Styling properties
  const [strokeColor, setStrokeColor] = useState<string>('#1c1917');
  const [fillColor, setFillColor] = useState<string>('transparent');
  const [strokeWidth, setStrokeWidth] = useState<number>(4);
  const [opacity, setOpacity] = useState<number>(1);

  // Viewport / Zoom / Pan
  const [viewport, setViewport] = useState<CanvasViewport>(() =>
    fitViewport(initial.elements, window.innerWidth, window.innerHeight),
  );

  // History stack for Undo / Redo
  const [history, setHistory] = useState<CanvasElement[][]>([initial.elements]);
  const [historyStep, setHistoryStep] = useState<number>(0);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [isExportOpen, setIsExportOpen] = useState(false);

  const stageRef = useRef<Konva.Stage | null>(null);
  const [autosave] = useState(() =>
    createAutosave(store, 1500, setSaveStatus, backup, (drawing) => {
      const stage = stageRef.current;
      try {
        return stage ? { ...drawing, thumbnail: makeThumbnail(stage) } : drawing;
      } catch {
        return drawing; // Canvas already torn down: keep the last thumbnail.
      }
    }),
  );

  // Record history after the change has rendered, so the snapshot is the new state.
  const [commits, setCommits] = useState(0);
  const commitHistory = useCallback(() => setCommits((n) => n + 1), []);
  useEffect(() => {
    if (!commits || history[historyStep] === elements) return;
    setHistory([...history.slice(0, historyStep + 1), elements]);
    setHistoryStep(historyStep + 1);
    // Runs once per commit; the other values are read as they are at that moment.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [commits]);

  const handleUndo = useCallback(() => {
    if (historyStep > 0) {
      const prevStep = historyStep - 1;
      setHistoryStep(prevStep);
      setElements(history[prevStep]);
      setSelectedIds([]);
    }
  }, [historyStep, history]);

  const handleRedo = useCallback(() => {
    if (historyStep < history.length - 1) {
      const nextStep = historyStep + 1;
      setHistoryStep(nextStep);
      setElements(history[nextStep]);
      setSelectedIds([]);
    }
  }, [historyStep, history]);

  const save = useCallback(() => {
    autosave.schedule({ ...initial, title, elements, updatedAt: Date.now() });
  }, [autosave, initial, title, elements]);

  // Save only real changes, so that opening a drawing does not reorder the dashboard.
  const loaded = useRef({ title: initial.title, elements: initial.elements });
  useEffect(() => {
    const changed = title !== loaded.current.title || elements !== loaded.current.elements;
    if (!changed && !unsynced) return;
    loaded.current = { title: '', elements: [] };
    save();
  }, [title, elements, unsynced, save]);

  useEffect(() => {
    const flush = () => void autosave.flush();
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [autosave]);

  useEffect(() => {
    if (saveStatus === 'saved') return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saveStatus]);

  // Group Selected Elements
  const handleGroupSelected = useCallback(() => {
    if (selectedIds.length < 2) return;
    const newGroupId = 'grp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
    setElements((prev) =>
      prev.map((el) => (selectedIds.includes(el.id) ? { ...el, groupId: newGroupId } : el))
    );
    commitHistory();
  }, [selectedIds, commitHistory]);

  // Ungroup Selected Elements
  const handleUngroupSelected = useCallback(() => {
    const targetGroupIds = new Set(
      elements.filter((el) => selectedIds.includes(el.id) && el.groupId).map((el) => el.groupId!)
    );
    if (targetGroupIds.size === 0) return;

    setElements((prev) =>
      prev.map((el) =>
        el.groupId && targetGroupIds.has(el.groupId) ? { ...el, groupId: undefined } : el
      )
    );
    commitHistory();
  }, [elements, selectedIds, commitHistory]);

  const insertCopies = useCallback(
    (source: CanvasElement[]) => {
      if (source.length === 0) return;
      const copies = cloneElements(source);
      setElements((prev) => [...prev, ...copies]);
      setSelectedIds(copies.map((el) => el.id));
      commitHistory();
    },
    [commitHistory]
  );

  const handleDuplicateSelected = useCallback(
    () => insertCopies(elements.filter((el) => selectedIds.includes(el.id))),
    [elements, selectedIds, insertCopies]
  );

  const clipboard = useRef<CanvasElement[]>([]);
  const copied = useRef('');
  const handleCopy = useCallback(() => {
    const picked = elements.filter((el) => selectedIds.includes(el.id));
    if (!picked.length) return null;
    clipboard.current = picked;
    // What we put on the system clipboard, to recognise our own copy when it is pasted.
    copied.current = toClipboard(picked);
    return copied.current;
  }, [elements, selectedIds]);
  const handlePaste = useCallback(() => {
    insertCopies(clipboard.current);
    // The next paste lands a step further on.
    clipboard.current = clipboard.current.map((el) => ({ ...el, x: el.x + 20, y: el.y + 20 }));
  }, [insertCopies]);

  // Delete Selected Elements (locked ones stay)
  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    setElements((prev) => prev.filter((el) => el.locked || !selectedIds.includes(el.id)));
    setSelectedIds([]);
    commitHistory();
  }, [selectedIds, commitHistory]);

  // Update properties on selected elements
  const handleUpdateSelectedElement = useCallback(
    (patch: Partial<CanvasElement>) => {
      if (selectedIds.length === 0) return;
      setElements((prev) =>
        prev.map((el) => (selectedIds.includes(el.id) && !el.locked ? { ...el, ...patch } : el))
      );
      commitHistory();
    },
    [selectedIds, commitHistory]
  );

  const change = useCallback(
    (next: (prev: CanvasElement[]) => CanvasElement[]) => {
      setElements(next);
      commitHistory();
    },
    [commitHistory]
  );
  const allLocked =
    selectedIds.length > 0 && elements.every((el) => !selectedIds.includes(el.id) || el.locked);
  const handleToggleLock = useCallback(() => {
    change((prev) =>
      prev.map((el) => (selectedIds.includes(el.id) ? { ...el, locked: allLocked ? undefined : true } : el))
    );
  }, [change, selectedIds, allLocked]);

  const [lineStyle, setLineStyle] = useState<LineStyle>('solid');
  const [snap, setSnap] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [finding, setFinding] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (presenting) return;
      if ((e.target as HTMLElement).closest('input, textarea, select, [role=dialog], [role=menu]')) {
        return;
      }

      if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
          e.preventDefault();
          handleUndo();
          return;
        }
        if (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z')) {
          e.preventDefault();
          handleRedo();
          return;
        }
        if (e.key.toLowerCase() === 'g' && !e.shiftKey) {
          e.preventDefault();
          handleGroupSelected();
          return;
        }
        if (e.key.toLowerCase() === 'g' && e.shiftKey) {
          e.preventDefault();
          handleUngroupSelected();
          return;
        }
        if (e.key.toLowerCase() === 'd') {
          e.preventDefault();
          handleDuplicateSelected();
          return;
        }
        if (e.key.toLowerCase() === 'f') {
          e.preventDefault();
          setFinding(true);
          return;
        }
        if (e.key === ']' || e.key === '[') {
          e.preventDefault();
          change((prev) => reorder(prev, selectedIds, e.key === ']' ? 'front' : 'back'));
          return;
        }
        if (e.key.toLowerCase() === 'l' && e.shiftKey) {
          e.preventDefault();
          handleToggleLock();
          return;
        }
        if (e.key.toLowerCase() === 'a') {
          e.preventDefault();
          setSelectedIds(elements.map((el) => el.id));
          return;
        }
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length > 0) {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }

      if (e.key.startsWith('Arrow') && selectedIds.length > 0) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        change((prev) =>
          prev.map((el) => (selectedIds.includes(el.id) && !el.locked ? { ...el, x: el.x + dx, y: el.y + dy } : el))
        );
        return;
      }

      // Browser shortcuts such as Ctrl+C must not switch tools.
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '1' || e.key.toLowerCase() === 'v') {
        setActiveTool('select');
      } else if (e.key === '2' || e.key.toLowerCase() === 'h') {
        setActiveTool('pan');
      } else if (e.key === '3' || e.key.toLowerCase() === 'r') {
        setActiveTool('rect');
      } else if (e.key === '4' || e.key.toLowerCase() === 'd') {
        setActiveTool('diamond');
      } else if (e.key === '5' || e.key.toLowerCase() === 'c') {
        setActiveTool('circle');
      } else if (e.key.toLowerCase() === 'y') {
        setActiveTool('triangle');
      } else if (e.key.toLowerCase() === 'f') {
        setActiveTool('frame');
      } else if (e.key.toLowerCase() === 'x') {
        setActiveTool('hexagon');
      } else if (e.key.toLowerCase() === 'g') {
        setActiveTool('parallelogram');
      } else if (e.key.toLowerCase() === 'k') {
        setActiveTool('laser');
      } else if (e.key.toLowerCase() === 's') {
        setActiveTool('star');
      } else if (e.key === '6' || e.key.toLowerCase() === 'a') {
        setActiveTool('arrow');
      } else if (e.key === '7' || e.key.toLowerCase() === 'l') {
        setActiveTool('line');
      } else if (e.key === '8' || e.key.toLowerCase() === 'p') {
        setActiveTool('pencil');
      } else if (e.key.toLowerCase() === 'b') {
        setActiveTool('highlighter');
      } else if (e.key.toLowerCase() === 'n') {
        setActiveTool('sticky');
      } else if (e.key === '9' || e.key.toLowerCase() === 't') {
        setActiveTool('text');
      } else if (e.key.toLowerCase() === 'e') {
        setActiveTool('eraser');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    elements,
    selectedIds,
    handleGroupSelected,
    handleUngroupSelected,
    handleDuplicateSelected,
    handleDeleteSelected,
    handleUndo,
    handleRedo,
    handleToggleLock,
    change,
    presenting,
  ]);

  /** The board point under the middle of the window. */
  const viewCentre = useCallback(
    (): Point => ({
      x: (window.innerWidth / 2 - viewport.x) / viewport.scale,
      y: (window.innerHeight / 2 - viewport.y) / viewport.scale,
    }),
    [viewport]
  );

  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  /** Adds new shapes on top of the board and selects them, as one undo step. */
  const addElements = useCallback(
    (added: CanvasElement[]) => {
      if (!added.length) return;
      change((prev) => [...prev, ...added]);
      setSelectedIds(added.map((el) => el.id));
      setActiveTool('select');
    },
    [change]
  );

  /** Images and saved drawing files, dropped, pasted or picked. */
  const addFiles = useCallback(
    async (files: File[], point: Point) => {
      const added: CanvasElement[] = [];
      const failed: string[] = [];
      for (const [i, file] of files.entries()) {
        const at = { x: point.x + i * 24, y: point.y + i * 24 };
        try {
          if (file.type.startsWith('image/')) {
            const src = await readDataUrl(file);
            const img = new Image();
            img.src = src;
            await img.decode();
            added.push(imageElement(src, img.width || 320, img.height || 320, at));
          } else {
            const parsed = parseElements(await file.text());
            if (!parsed?.length) throw new Error('No shapes in file');
            added.push(...centreAt(cloneElements(parsed, 0), at));
          }
        } catch (error) {
          console.error('Could not add file', error);
          failed.push(file.name || 'that file');
        }
      }
      addElements(added);
      setNotice(failed.length ? `Could not open ${failed.join(', ')}. Use an image or an ExcelDraw JSON file.` : '');
    },
    [addElements]
  );

  useEffect(() => {
    // Typing fields, dialogs and menus keep the browser's own copy and paste.
    const ignored = (e: Event) =>
      presenting || !!(e.target as HTMLElement).closest?.('input, textarea, select, [role=dialog], [role=menu]');
    const onCopy = (e: ClipboardEvent) => {
      if (ignored(e)) return;
      const text = handleCopy();
      if (!text) return;
      e.clipboardData?.setData('text/plain', text);
      e.preventDefault();
    };
    const onPaste = (e: ClipboardEvent) => {
      if (ignored(e)) return;
      e.preventDefault();
      const images = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'));
      if (images.length) return void addFiles(images, viewCentre());
      const text = e.clipboardData?.getData('text/plain') ?? '';
      // Our own copy keeps stepping away from the original.
      if (!text || text === copied.current) return handlePaste();
      const parsed = parseElements(text);
      if (parsed) addElements(centreAt(cloneElements(parsed, 0), viewCentre()));
      else if (text.trim()) addElements([textElement(text.replace(/\r\n?/g, '\n').trimEnd(), viewCentre())]);
    };
    window.addEventListener('copy', onCopy);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('copy', onCopy);
      window.removeEventListener('paste', onPaste);
    };
  }, [presenting, handleCopy, handlePaste, addElements, addFiles, viewCentre]);

  function onDrop(e: React.DragEvent) {
    const files = [...e.dataTransfer.files];
    if (!files.length) return;
    e.preventDefault();
    if (presenting) return;
    void addFiles(files, {
      x: (e.clientX - viewport.x) / viewport.scale,
      y: (e.clientY - viewport.y) / viewport.scale,
    });
  }

  const selectedElements = elements.filter((el) => selectedIds.includes(el.id));
  const canGroup = selectedIds.length >= 2;
  const canUngroup = selectedElements.some((el) => !!el.groupId);

  function openMenu(e: React.MouseEvent) {
    // Text fields keep the browser's own menu.
    if ((e.target as HTMLElement).tagName !== 'CANVAS') return;
    e.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;
    stage.setPointersPositions(e.nativeEvent);
    const pointer = stage.getPointerPosition();
    let node: Konva.Node | null = pointer ? stage.getIntersection(pointer) : null;
    while (node && !elements.some((el) => el.id === node!.id())) node = node.getParent();
    const hit = node && elements.find((el) => el.id === node!.id());
    if (hit && !selectedIds.includes(hit.id)) {
      setSelectedIds(hit.groupId ? elements.filter((el) => el.groupId === hit.groupId).map((el) => el.id) : [hit.id]);
    } else if (!hit) {
      setSelectedIds([]);
    }
    setActiveTool('select');
    setMenu({ x: e.clientX, y: e.clientY });
  }

  /** Emoji are ordinary text elements, so they move, resize and export like any other. */
  function stamp(emoji: string) {
    const size = 48;
    const id = `text_${crypto.randomUUID()}`;
    change((prev) => [...prev, {
      id, type: 'text', text: emoji, fontSize: size, fontFamily: 'sans-serif',
      x: (window.innerWidth / 2 - viewport.x) / viewport.scale - size / 2,
      y: (window.innerHeight / 2 - viewport.y) / viewport.scale - size / 2,
      stroke: '#1c1917', fill: '#1c1917', strokeWidth: 1, opacity: 1,
    }]);
    setSelectedIds([id]);
    setActiveTool('select');
  }

  /** Centres one element on screen and selects it. */
  function reveal(el: CanvasElement) {
    const box = elementBox(el);
    setViewport({ scale: 1, x: window.innerWidth / 2 - box.x - box.width / 2, y: window.innerHeight / 2 - box.y - box.height / 2 });
    setSelectedIds([el.id]);
    setActiveTool('select');
  }

  useEditorMcp({
    id: initial.id,
    title,
    setTitle,
    elements,
    selectedIds,
    setSelectedIds,
    change,
    setViewport,
    undo: handleUndo,
    redo: handleRedo,
    present: (on) => {
      setSelectedIds([]);
      setActiveTool(on ? 'laser' : 'select');
      setPresenting(on);
    },
    stageRef,
  });

  const none = selectedIds.length === 0;
  const menuItems: MenuItem[] = [
    {
      label: 'Copy',
      keys: 'Ctrl C',
      run: () => {
        const text = handleCopy();
        // Without this, Ctrl+V after a menu copy would paste whatever was copied before.
        if (text) navigator.clipboard?.writeText(text).catch(() => {});
      },
      disabled: none,
    },
    { label: 'Paste', keys: 'Ctrl V', run: handlePaste, disabled: !clipboard.current.length },
    { label: 'Duplicate', keys: 'Ctrl D', run: handleDuplicateSelected, disabled: none },
    { label: 'Group', keys: 'Ctrl G', run: handleGroupSelected, disabled: selectedIds.length < 2, divider: true },
    { label: 'Ungroup', keys: 'Ctrl Shift G', run: handleUngroupSelected, disabled: !elements.some((el) => selectedIds.includes(el.id) && el.groupId) },
    { label: 'Bring to front', keys: 'Ctrl ]', run: () => change((prev) => reorder(prev, selectedIds, 'front')), disabled: none, divider: true },
    { label: 'Send to back', keys: 'Ctrl [', run: () => change((prev) => reorder(prev, selectedIds, 'back')), disabled: none },
    { label: allLocked ? 'Unlock' : 'Lock', keys: 'Ctrl Shift L', run: handleToggleLock, disabled: none },
    { label: 'Select all', keys: 'Ctrl A', run: () => setSelectedIds(elements.map((el) => el.id)), disabled: !elements.length, divider: true },
    { label: 'Delete', keys: 'Del', run: handleDeleteSelected, disabled: none },
  ];

  const currentDrawing: Drawing = { ...initial, title, elements };
  const showInspector =
    selectedIds.length > 0 || !['select', 'pan', 'eraser', 'image', 'laser', 'frame'].includes(activeTool);

  return (
    <div
      data-drawing={initial.id}
      onContextMenu={openMenu}
      onDragOver={(e) => e.dataTransfer.types.includes('Files') && e.preventDefault()}
      onDrop={onDrop}
      className="w-screen h-dvh overflow-hidden bg-[var(--color-paper)] text-[var(--color-ink)] font-sans relative select-none">
      <EditorTopBar
        title={title}
        onTitleChange={setTitle}
        saveStatus={saveStatus}
        onRetry={save}
        onOpenExport={() => setIsExportOpen(true)}
      >
        <BoardTools
          onStamp={stamp}
          onFind={() => setFinding(true)}
          mapOpen={showMap}
          onToggleMap={() => setShowMap((on) => !on)}
          onPresent={() => {
            setSelectedIds([]);
            setActiveTool('laser');
            setPresenting(true);
          }}
        />
      </EditorTopBar>

      {finding && <FindBar elements={elements} onPick={reveal} onClose={() => setFinding(false)} />}
      {showMap && <Minimap elements={elements} viewport={viewport} setViewport={setViewport} />}
      {presenting && (
        <Presentation
          elements={elements}
          setViewport={setViewport}
          onExit={() => {
            setPresenting(false);
            setActiveTool('select');
          }}
        />
      )}

      {/* Inspector: only while there is something to style */}
      {showInspector && (
        <div className="fixed z-40 pointer-events-none max-md:inset-x-2 max-md:bottom-32 max-md:h-[38vh] max-md:items-end md:right-3 md:top-[4.25rem] md:bottom-20 md:items-start flex justify-end">
          <div className="pointer-events-auto flex max-h-full max-md:w-full">
            <PropertiesPanel
              selectedElements={selectedElements}
              strokeColor={strokeColor}
              setStrokeColor={(c) => {
                setStrokeColor(c);
                handleUpdateSelectedElement({ stroke: c });
              }}
              fillColor={fillColor}
              setFillColor={(c) => {
                setFillColor(c);
                handleUpdateSelectedElement({ fill: c });
              }}
              strokeWidth={strokeWidth}
              setStrokeWidth={(w) => {
                setStrokeWidth(w);
                handleUpdateSelectedElement({ strokeWidth: w });
              }}
              opacity={opacity}
              setOpacity={(op) => {
                setOpacity(op);
                handleUpdateSelectedElement({ opacity: op });
              }}
              onDeleteSelected={handleDeleteSelected}
              onDuplicateSelected={handleDuplicateSelected}
              onGroupSelected={handleGroupSelected}
              onUngroupSelected={handleUngroupSelected}
              onUpdateElementProperties={handleUpdateSelectedElement}
              canGroup={canGroup}
              canUngroup={canUngroup}
            >
              <ArrangeControls
                lineStyle={lineStyle}
                onLineStyle={(style) => {
                  setLineStyle(style);
                  handleUpdateSelectedElement({ dash: dashFor(style, strokeWidth) });
                }}
                count={selectedIds.length}
                locked={allLocked}
                onOrder={(to) => change((prev) => reorder(prev, selectedIds, to))}
                onLock={handleToggleLock}
                onAlign={(to) => change((prev) => align(prev, selectedIds, to))}
                onDistribute={(axis) => change((prev) => distribute(prev, selectedIds, axis))}
              />
            </PropertiesPanel>
          </div>
        </div>
      )}

      <Toolbar
        activeTool={activeTool}
        setActiveTool={setActiveTool}
        onImageUpload={(file) => void addFiles([file], viewCentre())}
      />

      <div className="fixed z-40 pointer-events-none max-md:inset-x-0 max-md:bottom-[4.5rem] md:right-3 md:bottom-3 flex justify-center">
        <div className="pointer-events-auto">
          <BottomControls
            viewport={viewport}
            setViewport={setViewport}
            snap={snap}
            onToggleSnap={() => setSnap((on) => !on)}
            canUndo={historyStep > 0}
            canRedo={historyStep < history.length - 1}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onFit={() => setViewport(fitViewport(elements, window.innerWidth, window.innerHeight))}
          />
        </div>
      </div>

      {/* Main Konva Infinite Canvas */}
      <KonvaCanvas
        elements={elements}
        setElements={setElements}
        selectedIds={selectedIds}
        setSelectedIds={setSelectedIds}
        activeTool={activeTool}
        setActiveTool={setActiveTool}
        strokeColor={strokeColor}
        fillColor={fillColor}
        strokeWidth={strokeWidth}
        opacity={opacity}
        dash={dashFor(lineStyle, strokeWidth)}
        snap={snap}
        viewport={viewport}
        setViewport={setViewport}
        onCommitHistory={commitHistory}
        stageRef={stageRef}
      />

      {notice && (
        <p role="alert" className="dock fixed z-50 top-16 left-1/2 -translate-x-1/2 w-[min(26rem,calc(100vw-1rem))] rounded-xl px-3 py-2 text-sm font-medium text-[var(--color-danger)]">
          {notice}
        </p>
      )}

      {menu && <ContextMenu x={menu.x} y={menu.y} items={menuItems} onClose={() => setMenu(null)} />}

      {/* Dialog Modals */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        stageRef={stageRef}
        currentDrawing={currentDrawing}
        selectedIds={selectedIds}
        onOpenFiles={(files) => void addFiles(files, viewCentre())}
      />
    </div>
  );
}

