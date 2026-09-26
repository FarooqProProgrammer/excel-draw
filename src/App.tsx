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
  const [selectedId, setSelectedId] = useState<string | null>(null);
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
      setSelectedId(null);
    }
  }, [historyStep, history]);

  const handleRedo = useCallback(() => {
    if (historyStep < history.length - 1) {
      const nextStep = historyStep + 1;
      setHistoryStep(nextStep);
      setElements(history[nextStep]);
      setSelectedId(null);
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

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        setElements((prev) => prev.filter((el) => el.id !== selectedId));
        setSelectedId(null);
        commitHistory();
      } else if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (e.ctrlKey && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        e.preventDefault();
        handleRedo();
      } else if (e.key === '1' || e.key === 'v') {
        setActiveTool('select');
      } else if (e.key === '2' || e.key === 'h') {
        setActiveTool('pan');
      } else if (e.key === '3' || e.key === 'r') {
        setActiveTool('rect');
      } else if (e.key === '4' || e.key === 'd') {
        setActiveTool('diamond');
      } else if (e.key === '5' || e.key === 'c') {
        setActiveTool('circle');
      } else if (e.key === '6' || e.key === 'a') {
        setActiveTool('arrow');
      } else if (e.key === '7' || e.key === 'l') {
        setActiveTool('line');
      } else if (e.key === '8' || e.key === 'p') {
        setActiveTool('pencil');
      } else if (e.key === '9' || e.key === 't') {
        setActiveTool('text');
      } else if (e.key === 'e') {
        setActiveTool('eraser');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, commitHistory, handleUndo, handleRedo]);

  // Handle New Drawing
  const handleNewDrawing = () => {
    const newId = generateId();
    setDrawingId(newId);
    setTitle('Untitled Sketch');
    setElements([]);
    setSelectedId(null);
    setHistory([[]]);
    setHistoryStep(0);
    setViewport({ x: 0, y: 0, scale: 1 });

    const url = new URL(window.location.href);
    url.searchParams.set('d', newId);
    window.history.pushState({}, '', url.toString());
  };

  // Duplicate Selected Element
  const handleDuplicateSelected = () => {
    if (!selectedId) return;
    const target = elements.find((el) => el.id === selectedId);
    if (!target) return;

    const duplicateId = 'shape_' + Date.now();
    const duplicated: CanvasElement = {
      ...target,
      id: duplicateId,
      x: target.x + 20,
      y: target.y + 20,
      points: target.points ? target.points.map((p) => p + 20) : undefined,
    };

    setElements((prev) => [...prev, duplicated]);
    setSelectedId(duplicateId);
    commitHistory();
  };

  // Delete Selected Element
  const handleDeleteSelected = () => {
    if (!selectedId) return;
    setElements((prev) => prev.filter((el) => el.id !== selectedId));
    setSelectedId(null);
    commitHistory();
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
        setSelectedId(newId);
        setActiveTool('select');
        commitHistory();
      };
    };
    reader.readAsDataURL(file);
  };

  const selectedElement = elements.find((el) => el.id === selectedId) || null;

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
              selectedElement={selectedElement}
              strokeColor={strokeColor}
              setStrokeColor={(c) => {
                setStrokeColor(c);
                if (selectedId) {
                  setElements((prev) =>
                    prev.map((el) => (el.id === selectedId ? { ...el, stroke: c } : el))
                  );
                  commitHistory();
                }
              }}
              fillColor={fillColor}
              setFillColor={(c) => {
                setFillColor(c);
                if (selectedId) {
                  setElements((prev) =>
                    prev.map((el) => (el.id === selectedId ? { ...el, fill: c } : el))
                  );
                  commitHistory();
                }
              }}
              strokeWidth={strokeWidth}
              setStrokeWidth={(w) => {
                setStrokeWidth(w);
                if (selectedId) {
                  setElements((prev) =>
                    prev.map((el) => (el.id === selectedId ? { ...el, strokeWidth: w } : el))
                  );
                  commitHistory();
                }
              }}
              opacity={opacity}
              setOpacity={setOpacity}
              onDeleteSelected={handleDeleteSelected}
              onDuplicateSelected={handleDuplicateSelected}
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
        selectedId={selectedId}
        setSelectedId={setSelectedId}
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
