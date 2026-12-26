import { useState, useEffect, useRef, useCallback } from 'react';
import type Konva from 'konva';
import { KonvaCanvas } from '../components/KonvaCanvas';
import { HeaderLeft } from '../components/HeaderLeft';
import { Toolbar } from '../components/Toolbar';
import { PropertiesPanel } from '../components/PropertiesPanel';
import { HeaderRight } from '../components/HeaderRight';
import { BottomControls } from '../components/BottomControls';
import { ExportModal } from '../components/ExportModal';
import { createAutosave, type SaveStatus } from '../storage/autosave';
import { makeThumbnail } from '../storage/thumbnail';
import type { Drawing, DrawingStore } from '../storage/types';
import type { CanvasElement, ToolType, CanvasViewport } from '../types/canvas';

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
  const [viewport, setViewport] = useState<CanvasViewport>({ x: 0, y: 0, scale: 1 });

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

  // Record history snapshot
  const commitHistory = useCallback(() => {
    setHistory((prev) => {
      const nextHistory = prev.slice(0, historyStep + 1);
      return [...nextHistory, elements];
    });
    setHistoryStep((prev) => prev + 1);
  }, [elements, historyStep]);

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

  // Duplicate Selected Elements
  const handleDuplicateSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const targets = elements.filter((el) => selectedIds.includes(el.id));
    if (targets.length === 0) return;

    const groupIdMap = new Map<string, string>();
    targets.forEach((el) => {
      if (el.groupId && !groupIdMap.has(el.groupId)) {
        groupIdMap.set(
          el.groupId,
          'grp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7)
        );
      }
    });

    const newElements: CanvasElement[] = targets.map((target) => {
      const duplicateId = 'shape_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now();
      const newGroupId = target.groupId ? groupIdMap.get(target.groupId) : undefined;

      return {
        ...target,
        id: duplicateId,
        groupId: newGroupId,
        x: target.x + 20,
        y: target.y + 20,
        points: target.points ? target.points.map((p) => p + 20) : undefined,
      };
    });

    setElements((prev) => [...prev, ...newElements]);
    setSelectedIds(newElements.map((el) => el.id));
    commitHistory();
  }, [elements, selectedIds, commitHistory]);

  // Delete Selected Elements
  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    setElements((prev) => prev.filter((el) => !selectedIds.includes(el.id)));
    setSelectedIds([]);
    commitHistory();
  }, [selectedIds, commitHistory]);

  // Update properties on selected elements
  const handleUpdateSelectedElement = useCallback(
    (patch: Partial<CanvasElement>) => {
      if (selectedIds.length === 0) return;
      setElements((prev) =>
        prev.map((el) => (selectedIds.includes(el.id) ? { ...el, ...patch } : el))
      );
      commitHistory();
    },
    [selectedIds, commitHistory]
  );

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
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
  ]);

  // Image Upload Handler
  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.src = dataUrl;
      img.onload = () => {
        const newId = 'img_' + Date.now();
        const maxDim = 320;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w *= ratio;
          h *= ratio;
        }

        const newEl: CanvasElement = {
          id: newId,
          type: 'image',
          x: (-viewport.x + window.innerWidth / 2) / viewport.scale - w / 2,
          y: (-viewport.y + window.innerHeight / 2) / viewport.scale - h / 2,
          width: w,
          height: h,
          src: dataUrl,
          stroke: '',
          fill: '',
          strokeWidth: 0,
          opacity: 1,
        };

        setElements((prev) => [...prev, newEl]);
        setSelectedIds([newId]);
        setActiveTool('select');
        commitHistory();
      };
    };
    reader.readAsDataURL(file);
  };

  const selectedElements = elements.filter((el) => selectedIds.includes(el.id));
  const canGroup = selectedIds.length >= 2;
  const canUngroup = selectedElements.some((el) => !!el.groupId);

  const currentDrawing: Drawing = { ...initial, title, elements };

  return (
    <div className="w-screen h-dvh overflow-hidden bg-[var(--color-paper)] text-[var(--color-ink)] font-sans relative select-none">
      {/* Top Header Bar Container */}
      <header className="fixed top-4 inset-x-0 z-40 pointer-events-none select-none">
        <div className="container max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto">
            <HeaderLeft
              title={title}
              onTitleChange={setTitle}
              canUndo={historyStep > 0}
              canRedo={historyStep < history.length - 1}
              onUndo={handleUndo}
              onRedo={handleRedo}
            />
          </div>

          <div className="pointer-events-auto ml-auto">
            <HeaderRight
              saveStatus={saveStatus}
              onRetry={save}
              onOpenExport={() => setIsExportOpen(true)}
            />
          </div>
        </div>
      </header>

      {/* Contextual Properties Inspector Container */}
      <div className="fixed top-20 max-sm:top-auto max-sm:bottom-36 inset-x-0 z-40 pointer-events-none select-none">
        <div className="container max-w-7xl mx-auto px-4 sm:px-6 flex">
          <div className="pointer-events-auto max-sm:w-full max-sm:max-h-[38vh] max-sm:overflow-y-auto max-sm:*:w-full">
            <PropertiesPanel
              selectedElements={selectedElements}
              strokeColor={strokeColor}
              setStrokeColor={(c) => {
                setStrokeColor(c);
                if (selectedIds.length > 0) {
                  setElements((prev) =>
                    prev.map((el) => (selectedIds.includes(el.id) ? { ...el, stroke: c } : el))
                  );
                  commitHistory();
                }
              }}
              fillColor={fillColor}
              setFillColor={(c) => {
                setFillColor(c);
                if (selectedIds.length > 0) {
                  setElements((prev) =>
                    prev.map((el) => (selectedIds.includes(el.id) ? { ...el, fill: c } : el))
                  );
                  commitHistory();
                }
              }}
              strokeWidth={strokeWidth}
              setStrokeWidth={(w) => {
                setStrokeWidth(w);
                if (selectedIds.length > 0) {
                  setElements((prev) =>
                    prev.map((el) => (selectedIds.includes(el.id) ? { ...el, strokeWidth: w } : el))
                  );
                  commitHistory();
                }
              }}
              opacity={opacity}
              setOpacity={(op) => {
                setOpacity(op);
                if (selectedIds.length > 0) {
                  setElements((prev) =>
                    prev.map((el) => (selectedIds.includes(el.id) ? { ...el, opacity: op } : el))
                  );
                  commitHistory();
                }
              }}
              onDeleteSelected={handleDeleteSelected}
              onDuplicateSelected={handleDuplicateSelected}
              onGroupSelected={handleGroupSelected}
              onUngroupSelected={handleUngroupSelected}
              onUpdateElementProperties={handleUpdateSelectedElement}
              canGroup={canGroup}
              canUngroup={canUngroup}
            />
          </div>
        </div>
      </div>

      {/* Bottom Center: Floating Tool Dock */}
      <Toolbar
        activeTool={activeTool}
        setActiveTool={setActiveTool}
        onImageUpload={handleImageUpload}
      />

      {/* Bottom Right: Zoom & Viewport Controls Container */}
      <div className="fixed bottom-6 max-sm:bottom-20 inset-x-0 z-40 pointer-events-none select-none">
        <div className="container max-w-7xl mx-auto px-4 sm:px-6 flex justify-end">
          <div className="pointer-events-auto">
            <BottomControls
              viewport={viewport}
              setViewport={setViewport}
            />
          </div>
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
        viewport={viewport}
        setViewport={setViewport}
        onCommitHistory={commitHistory}
        stageRef={stageRef}
      />

      {/* Dialog Modals */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        stageRef={stageRef}
        currentDrawing={currentDrawing}
      />
    </div>
  );
}

