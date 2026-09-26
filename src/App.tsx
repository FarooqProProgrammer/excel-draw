import { useState, useEffect, useRef, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from './config/firebase';
import { KonvaCanvas } from './components/KonvaCanvas';
import { HeaderLeft } from './components/HeaderLeft';
import { Toolbar } from './components/Toolbar';
import { PropertiesPanel } from './components/PropertiesPanel';
import { HeaderRight } from './components/HeaderRight';
import { BottomControls } from './components/BottomControls';
import { AuthModal } from './components/AuthModal';
import { MyDrawingsModal } from './components/MyDrawingsModal';
import { GoogleDriveModal } from './components/GoogleDriveModal';
import { ExportModal } from './components/ExportModal';
import { 
  saveDrawingToCloud, 
  loadDrawingFromCloud, 
  getUserDrawingsFromCloud, 
  deleteDrawingFromCloud 
} from './services/firebaseStorage';
import { isGoogleDriveConnected } from './services/googleDriveService';
import type { ExcalidrawFileData, DrawingMetadata, UserProfile } from './types/drawing';
import type { CanvasElement, ToolType, CanvasViewport } from './types/canvas';

function generateId(): string {
  return 'drawing_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now();
}

function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [drawingId, setDrawingId] = useState<string>(generateId());
  const [title, setTitle] = useState<string>('Untitled Sketch');
  const [elements, setElements] = useState<CanvasElement[]>([]);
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
  const [history, setHistory] = useState<CanvasElement[][]>([[]]);
  const [historyStep, setHistoryStep] = useState<number>(0);

  // Status & Cloud Data
  const [drawingsList, setDrawingsList] = useState<DrawingMetadata[]>([]);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'local' | 'error'>('local');

  // Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isDrawingsOpen, setIsDrawingsOpen] = useState(false);
  const [isDriveOpen, setIsDriveOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const stageRef = useRef<any>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // Listen to Firebase Auth
  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
        if (fbUser) {
          setUser({
            uid: fbUser.uid,
            email: fbUser.email,
            displayName: fbUser.displayName,
            photoURL: fbUser.photoURL,
            isAnonymous: fbUser.isAnonymous,
          });
        } else {
          setUser({
            uid: 'guest',
            email: null,
            displayName: 'Guest User',
            photoURL: null,
            isAnonymous: true,
          });
        }
      });
      return () => unsubscribe();
    } else {
      setUser({
        uid: 'guest',
        email: null,
        displayName: 'Guest User',
        photoURL: null,
        isAnonymous: true,
      });
    }
  }, []);

  // Fetch drawings list
  const refreshDrawingsList = useCallback(async () => {
    const list = await getUserDrawingsFromCloud(user?.uid);
    setDrawingsList(list);
  }, [user?.uid]);

  useEffect(() => {
    refreshDrawingsList();
  }, [refreshDrawingsList]);

  // Load drawing from URL query param if present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('d');
    if (id) {
      loadDrawingFromCloud(id).then((data) => {
        if (data) {
          setDrawingId(data.id);
          setTitle(data.title || 'Untitled Sketch');
          setElements(data.elements || []);
          setHistory([data.elements || []]);
          setHistoryStep(0);
          setSelectedIds([]);
        }
      });
    }
  }, []);

  // Auto-save logic (Firebase + Google Drive + LocalStorage)
  useEffect(() => {
    setSaveStatus('saving');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

    saveTimerRef.current = setTimeout(async () => {
      const drawingData: ExcalidrawFileData = {
        id: drawingId,
        title,
        elements,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        userId: user?.uid || 'guest',
      };

      try {
        const result = await saveDrawingToCloud(drawingData, user?.uid);
        setSaveStatus(result.source === 'local' ? 'local' : 'saved');
        refreshDrawingsList();

        const url = new URL(window.location.href);
        if (url.searchParams.get('d') !== drawingId) {
          url.searchParams.set('d', drawingId);
          window.history.replaceState({}, '', url.toString());
        }
      } catch (err) {
        console.error('Save error:', err);
        setSaveStatus('error');
      }
    }, 1500);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [elements, title, drawingId, user?.uid, refreshDrawingsList]);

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

  // Handle New Drawing
  const handleNewDrawing = () => {
    const newId = generateId();
    setDrawingId(newId);
    setTitle('Untitled Sketch');
    setElements([]);
    setSelectedIds([]);
    setHistory([[]]);
    setHistoryStep(0);
    setViewport({ x: 0, y: 0, scale: 1 });

    const url = new URL(window.location.href);
    url.searchParams.set('d', newId);
    window.history.pushState({}, '', url.toString());
  };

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

  const currentDrawing: ExcalidrawFileData = {
    id: drawingId,
    title,
    elements,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    userId: user?.uid || 'guest',
  };

  return (
    <div className="w-screen h-screen overflow-hidden bg-[var(--color-paper)] text-[var(--color-ink)] font-sans relative select-none">
      {/* Top Header Bar Container */}
      <header className="fixed top-4 inset-x-0 z-40 pointer-events-none select-none">
        <div className="container max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <div className="pointer-events-auto">
            <HeaderLeft
              title={title}
              onTitleChange={setTitle}
              canUndo={historyStep > 0}
              canRedo={historyStep < history.length - 1}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onNewDrawing={handleNewDrawing}
            />
          </div>

          <div className="pointer-events-auto">
            <HeaderRight
              saveStatus={saveStatus}
              user={user}
              isDriveConnected={isGoogleDriveConnected()}
              onOpenAuth={() => setIsAuthOpen(true)}
              onOpenDrawings={() => setIsDrawingsOpen(true)}
              onOpenGoogleDrive={() => setIsDriveOpen(true)}
              onOpenExport={() => setIsExportOpen(true)}
            />
          </div>
        </div>
      </header>

      {/* Contextual Properties Inspector Container */}
      <div className="fixed top-20 inset-x-0 z-40 pointer-events-none select-none">
        <div className="container max-w-7xl mx-auto px-4 sm:px-6 flex">
          <div className="pointer-events-auto">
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
      <div className="fixed bottom-6 inset-x-0 z-40 pointer-events-none select-none">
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
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        user={user}
        onAuthSuccess={refreshDrawingsList}
      />

      <MyDrawingsModal
        isOpen={isDrawingsOpen}
        onClose={() => setIsDrawingsOpen(false)}
        drawings={drawingsList}
        activeDrawingId={drawingId}
        onSelectDrawing={async (id) => {
          const loaded = await loadDrawingFromCloud(id);
          if (loaded) {
            setDrawingId(loaded.id);
            setTitle(loaded.title || 'Untitled Sketch');
            setElements(loaded.elements || []);
            setHistory([loaded.elements || []]);
            setHistoryStep(0);
            const url = new URL(window.location.href);
            url.searchParams.set('d', loaded.id);
            window.history.pushState({}, '', url.toString());
          }
        }}
        onNewDrawing={handleNewDrawing}
        onDeleteDrawing={async (id) => {
          await deleteDrawingFromCloud(id, user?.uid);
          await refreshDrawingsList();
          if (drawingId === id) handleNewDrawing();
        }}
        onDuplicateDrawing={async (id) => {
          const src = await loadDrawingFromCloud(id);
          if (src) {
            const duplicated: ExcalidrawFileData = {
              ...src,
              id: generateId(),
              title: `${src.title} (Copy)`,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };
            await saveDrawingToCloud(duplicated, user?.uid);
            await refreshDrawingsList();
          }
        }}
      />

      <GoogleDriveModal
        isOpen={isDriveOpen}
        onClose={() => setIsDriveOpen(false)}
        currentDrawing={currentDrawing}
        onLoadDrawing={(data) => {
          setDrawingId(data.id);
          setTitle(data.title || 'Untitled Sketch');
          setElements(data.elements || []);
          setHistory([data.elements || []]);
          setHistoryStep(0);
        }}
      />

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        stageRef={stageRef}
        currentDrawing={currentDrawing}
      />
    </div>
  );
}

export default App;
