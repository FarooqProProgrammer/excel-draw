import { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Stage, 
  Layer, 
  Rect, 
  Circle, 
  Line, 
  Arrow, 
  Text as KonvaText, 
  Image as KonvaImage, 
  Transformer 
} from 'react-konva';
import type { CanvasElement, ToolType, CanvasViewport } from '../types/canvas';

interface KonvaCanvasProps {
  elements: CanvasElement[];
  setElements: (elements: CanvasElement[] | ((prev: CanvasElement[]) => CanvasElement[])) => void;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  activeTool: ToolType;
  setActiveTool: (tool: ToolType) => void;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  opacity: number;
  viewport: CanvasViewport;
  setViewport: (vp: CanvasViewport | ((prev: CanvasViewport) => CanvasViewport)) => void;
  onCommitHistory?: () => void;
  stageRef: React.RefObject<any>;
}

// Helper to render HTMLImage in Konva
const URLImage = ({ element, isSelected, onSelect, onChange }: any) => {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!element.src) return;
    const img = new window.Image();
    img.src = element.src;
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      setImage(img);
    };
  }, [element.src]);

  return (
    <KonvaImage
      id={element.id}
      image={image || undefined}
      x={element.x}
      y={element.y}
      width={element.width || 200}
      height={element.height || 150}
      rotation={element.rotation || 0}
      scaleX={element.scaleX || 1}
      scaleY={element.scaleY || 1}
      opacity={element.opacity || 1}
      draggable={isSelected}
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => {
        onChange({
          ...element,
          x: e.target.x(),
          y: e.target.y(),
        });
      }}
      onTransformEnd={(e) => {
        const node = e.target;
        onChange({
          ...element,
          x: node.x(),
          y: node.y(),
          rotation: node.rotation(),
          scaleX: node.scaleX(),
          scaleY: node.scaleY(),
        });
      }}
    />
  );
};

export const KonvaCanvas = ({
  elements,
  setElements,
  selectedId,
  setSelectedId,
  activeTool,
  setActiveTool,
  strokeColor,
  fillColor,
  strokeWidth,
  opacity,
  viewport,
  setViewport,
  onCommitHistory,
  stageRef,
}: KonvaCanvasProps) => {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [isDrawing, setIsDrawing] = useState(false);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingTextPos, setEditingTextPos] = useState<{ x: number; y: number } | null>(null);
  const [editingTextValue, setEditingTextValue] = useState('');

  const transformerRef = useRef<any>(null);

  // Resize handler
  useEffect(() => {
    const handleResize = () => {
      setSize({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Update Transformer when selection changes
  useEffect(() => {
    if (!transformerRef.current) return;
    if (selectedId && activeTool === 'select') {
      const stage = stageRef.current;
      const selectedNode = stage.findOne('#' + selectedId);
      if (selectedNode) {
        transformerRef.current.nodes([selectedNode]);
        transformerRef.current.getLayer()?.batchDraw();
        return;
      }
    }
    transformerRef.current.nodes([]);
    transformerRef.current.getLayer()?.batchDraw();
  }, [selectedId, activeTool, elements, stageRef]);

  // Transform coordinates from screen to canvas space
  const getCanvasPoint = useCallback(
    (stage: any) => {
      const pointer = stage.getPointerPosition();
      if (!pointer) return { x: 0, y: 0 };
      return {
        x: (pointer.x - viewport.x) / viewport.scale,
        y: (pointer.y - viewport.y) / viewport.scale,
      };
    },
    [viewport]
  );

  // Mouse Down / Touch Start
  const handleMouseDown = (e: any) => {
    const stage = stageRef.current;
    if (!stage) return;

    // Pan mode or middle click or spacebar
    if (activeTool === 'pan' || e.evt.button === 1 || e.evt.spaceKey) {
      return;
    }

    const clickedOnEmpty = e.target === stage;
    const pt = getCanvasPoint(stage);

    if (activeTool === 'select') {
      if (clickedOnEmpty) {
        setSelectedId(null);
      }
      return;
    }

    if (activeTool === 'eraser') {
      if (!clickedOnEmpty && e.target.id()) {
        setElements((prev) => prev.filter((el) => el.id !== e.target.id()));
        if (selectedId === e.target.id()) setSelectedId(null);
        if (onCommitHistory) onCommitHistory();
      }
      return;
    }

    if (activeTool === 'text') {
      const newId = 'text_' + Date.now();
      const newElement: CanvasElement = {
        id: newId,
        type: 'text',
        x: pt.x,
        y: pt.y,
        text: 'Type text here',
        fontSize: 22,
        fontFamily: 'sans-serif',
        stroke: strokeColor,
        fill: strokeColor,
        strokeWidth: 1,
        opacity,
      };
      setElements((prev) => [...prev, newElement]);
      setSelectedId(newId);
      setActiveTool('select');
      setEditingTextId(newId);
      setEditingTextValue('Type text here');
      setEditingTextPos({
        x: pt.x * viewport.scale + viewport.x,
        y: pt.y * viewport.scale + viewport.y,
      });
      if (onCommitHistory) onCommitHistory();
      return;
    }

    setIsDrawing(true);
    const newId = 'shape_' + Date.now();

    let newEl: CanvasElement;
    if (activeTool === 'rect') {
      newEl = {
        id: newId,
        type: 'rect',
        x: pt.x,
        y: pt.y,
        width: 1,
        height: 1,
        stroke: strokeColor,
        fill: fillColor === 'transparent' ? '' : fillColor,
        strokeWidth,
        opacity,
      };
    } else if (activeTool === 'circle') {
      newEl = {
        id: newId,
        type: 'circle',
        x: pt.x,
        y: pt.y,
        width: 1,
        height: 1,
        stroke: strokeColor,
        fill: fillColor === 'transparent' ? '' : fillColor,
        strokeWidth,
        opacity,
      };
    } else if (activeTool === 'diamond') {
      newEl = {
        id: newId,
        type: 'diamond',
        x: pt.x,
        y: pt.y,
        width: 1,
        height: 1,
        points: [0, 0, 0, 0, 0, 0, 0, 0],
        stroke: strokeColor,
        fill: fillColor === 'transparent' ? '' : fillColor,
        strokeWidth,
        opacity,
      };
    } else if (activeTool === 'arrow') {
      newEl = {
        id: newId,
        type: 'arrow',
        x: 0,
        y: 0,
        points: [pt.x, pt.y, pt.x, pt.y],
        stroke: strokeColor,
        fill: strokeColor,
        strokeWidth,
        opacity,
      };
    } else if (activeTool === 'line') {
      newEl = {
        id: newId,
        type: 'line',
        x: 0,
        y: 0,
        points: [pt.x, pt.y, pt.x, pt.y],
        stroke: strokeColor,
        fill: fillColor,
        strokeWidth,
        opacity,
      };
    } else {
      // pencil
      newEl = {
        id: newId,
        type: 'pencil',
        x: 0,
        y: 0,
        points: [pt.x, pt.y],
        stroke: strokeColor,
        fill: 'transparent',
        strokeWidth,
        opacity,
      };
    }

    setElements((prev) => [...prev, newEl]);
    setSelectedId(newId);
  };

  // Mouse Move / Touch Move
  const handleMouseMove = () => {
    if (!isDrawing) return;
    const stage = stageRef.current;
    if (!stage) return;

    const pt = getCanvasPoint(stage);

    setElements((prev) => {
      if (prev.length === 0) return prev;
      const last = { ...prev[prev.length - 1] };

      if (last.type === 'rect' || last.type === 'circle') {
        last.width = pt.x - last.x;
        last.height = pt.y - last.y;
      } else if (last.type === 'diamond') {
        const w = pt.x - last.x;
        const h = pt.y - last.y;
        last.width = w;
        last.height = h;
        last.points = [
          w / 2, 0,       // top
          w, h / 2,       // right
          w / 2, h,       // bottom
          0, h / 2,       // left
        ];
      } else if (last.type === 'arrow' || last.type === 'line') {
        if (last.points && last.points.length >= 2) {
          last.points = [last.points[0], last.points[1], pt.x, pt.y];
        }
      } else if (last.type === 'pencil') {
        if (last.points) {
          last.points = [...last.points, pt.x, pt.y];
        }
      }

      return [...prev.slice(0, -1), last];
    });
  };

  // Mouse Up / Touch End
  const handleMouseUp = () => {
    if (isDrawing) {
      setIsDrawing(false);
      // Auto-switch back to select tool after creating shape
      if (activeTool !== 'pencil' && activeTool !== 'eraser') {
        setActiveTool('select');
      }
      if (onCommitHistory) onCommitHistory();
    }
  };

  // Wheel Zoom & Pan
  const handleWheel = (e: any) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;

    // Trackpad pinch or Ctrl + wheel = Zoom
    if (e.evt.ctrlKey || e.evt.metaKey) {
      const scaleBy = 1.05;
      const oldScale = viewport.scale;
      const pointer = stage.getPointerPosition() || { x: size.width / 2, y: size.height / 2 };

      const mousePointTo = {
        x: (pointer.x - viewport.x) / oldScale,
        y: (pointer.y - viewport.y) / oldScale,
      };

      const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
      const clampedScale = Math.max(0.1, Math.min(newScale, 5));

      setViewport({
        scale: clampedScale,
        x: pointer.x - mousePointTo.x * clampedScale,
        y: pointer.y - mousePointTo.y * clampedScale,
      });
    } else {
      // Regular wheel = Pan
      setViewport((prev) => ({
        ...prev,
        x: prev.x - e.evt.deltaX,
        y: prev.y - e.evt.deltaY,
      }));
    }
  };

  const handleTextEditSubmit = () => {
    if (editingTextId && editingTextValue.trim()) {
      setElements((prev) =>
        prev.map((el) => (el.id === editingTextId ? { ...el, text: editingTextValue } : el))
      );
      if (onCommitHistory) onCommitHistory();
    }
    setEditingTextId(null);
    setEditingTextPos(null);
  };

  return (
    <div className="w-full h-full relative bg-[var(--color-paper)] overflow-hidden select-none">
      {/* Background Dot Grid */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-60 dark:opacity-30"
        style={{
          backgroundImage: 'radial-gradient(circle, var(--color-rule) 1.2px, transparent 1.2px)',
          backgroundSize: `${24 * viewport.scale}px ${24 * viewport.scale}px`,
          backgroundPosition: `${viewport.x}px ${viewport.y}px`,
        }}
      />

      {/* Stage */}
      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        x={viewport.x}
        y={viewport.y}
        scaleX={viewport.scale}
        scaleY={viewport.scale}
        draggable={activeTool === 'pan'}
        onDragEnd={(e) => {
          if (e.target === stageRef.current) {
            setViewport((prev) => ({
              ...prev,
              x: e.target.x(),
              y: e.target.y(),
            }));
          }
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleMouseDown}
        onTouchMove={handleMouseMove}
        onTouchEnd={handleMouseUp}
        onWheel={handleWheel}
        style={{
          cursor:
            activeTool === 'pan'
              ? 'grab'
              : activeTool === 'select'
              ? 'default'
              : activeTool === 'eraser'
              ? 'crosshair'
              : 'crosshair',
        }}
      >
        <Layer>
          {elements.map((el) => {
            const isSelected = el.id === selectedId;

            if (el.type === 'rect') {
              return (
                <Rect
                  key={el.id}
                  id={el.id}
                  x={el.x}
                  y={el.y}
                  width={el.width}
                  height={el.height}
                  stroke={el.stroke}
                  fill={el.fill}
                  strokeWidth={el.strokeWidth}
                  cornerRadius={6}
                  opacity={el.opacity}
                  rotation={el.rotation || 0}
                  scaleX={el.scaleX || 1}
                  scaleY={el.scaleY || 1}
                  draggable={activeTool === 'select'}
                  onClick={() => setSelectedId(el.id)}
                  onTap={() => setSelectedId(el.id)}
                  onDragEnd={(e) => {
                    setElements((prev) =>
                      prev.map((item) =>
                        item.id === el.id ? { ...item, x: e.target.x(), y: e.target.y() } : item
                      )
                    );
                    if (onCommitHistory) onCommitHistory();
                  }}
                  onTransformEnd={(e) => {
                    const node = e.target;
                    setElements((prev) =>
                      prev.map((item) =>
                        item.id === el.id
                          ? {
                              ...item,
                              x: node.x(),
                              y: node.y(),
                              rotation: node.rotation(),
                              scaleX: node.scaleX(),
                              scaleY: node.scaleY(),
                            }
                          : item
                      )
                    );
                    if (onCommitHistory) onCommitHistory();
                  }}
                />
              );
            }

            if (el.type === 'circle') {
              const radiusX = Math.abs((el.width || 10) / 2);
              const radiusY = Math.abs((el.height || 10) / 2);
              return (
                <Circle
                  key={el.id}
                  id={el.id}
                  x={el.x + (el.width || 0) / 2}
                  y={el.y + (el.height || 0) / 2}
                  radius={Math.max(radiusX, radiusY)}
                  stroke={el.stroke}
                  fill={el.fill}
                  strokeWidth={el.strokeWidth}
                  opacity={el.opacity}
                  rotation={el.rotation || 0}
                  scaleX={el.scaleX || 1}
                  scaleY={el.scaleY || 1}
                  draggable={activeTool === 'select'}
                  onClick={() => setSelectedId(el.id)}
                  onTap={() => setSelectedId(el.id)}
                  onDragEnd={(e) => {
                    setElements((prev) =>
                      prev.map((item) =>
                        item.id === el.id
                          ? {
                              ...item,
                              x: e.target.x() - (item.width || 0) / 2,
                              y: e.target.y() - (item.height || 0) / 2,
                            }
                          : item
                      )
                    );
                    if (onCommitHistory) onCommitHistory();
                  }}
                />
              );
            }

            if (el.type === 'diamond') {
              return (
                <Line
                  key={el.id}
                  id={el.id}
                  x={el.x}
                  y={el.y}
                  points={el.points || [0, 0]}
                  closed
                  stroke={el.stroke}
                  fill={el.fill}
                  strokeWidth={el.strokeWidth}
                  opacity={el.opacity}
                  rotation={el.rotation || 0}
                  scaleX={el.scaleX || 1}
                  scaleY={el.scaleY || 1}
                  draggable={activeTool === 'select'}
                  onClick={() => setSelectedId(el.id)}
                  onTap={() => setSelectedId(el.id)}
                  onDragEnd={(e) => {
                    setElements((prev) =>
                      prev.map((item) =>
                        item.id === el.id ? { ...item, x: e.target.x(), y: e.target.y() } : item
                      )
                    );
                    if (onCommitHistory) onCommitHistory();
                  }}
                />
              );
            }

            if (el.type === 'arrow') {
              return (
                <Arrow
                  key={el.id}
                  id={el.id}
                  points={el.points || [0, 0, 0, 0]}
                  pointerLength={10}
                  pointerWidth={10}
                  stroke={el.stroke}
                  fill={el.stroke}
                  strokeWidth={el.strokeWidth}
                  opacity={el.opacity}
                  draggable={activeTool === 'select'}
                  onClick={() => setSelectedId(el.id)}
                  onTap={() => setSelectedId(el.id)}
                  onDragEnd={(e) => {
                    const dx = e.target.x();
                    const dy = e.target.y();
                    setElements((prev) =>
                      prev.map((item) =>
                        item.id === el.id && item.points
                          ? {
                              ...item,
                              points: item.points.map((val, idx) => (idx % 2 === 0 ? val + dx : val + dy)),
                            }
                          : item
                      )
                    );
                    e.target.position({ x: 0, y: 0 });
                    if (onCommitHistory) onCommitHistory();
                  }}
                />
              );
            }

            if (el.type === 'line' || el.type === 'pencil') {
              return (
                <Line
                  key={el.id}
                  id={el.id}
                  points={el.points || [0, 0]}
                  stroke={el.stroke}
                  strokeWidth={el.strokeWidth}
                  lineCap="round"
                  lineJoin="round"
                  tension={el.type === 'pencil' ? 0.5 : 0}
                  opacity={el.opacity}
                  draggable={activeTool === 'select'}
                  onClick={() => setSelectedId(el.id)}
                  onTap={() => setSelectedId(el.id)}
                  onDragEnd={(e) => {
                    const dx = e.target.x();
                    const dy = e.target.y();
                    setElements((prev) =>
                      prev.map((item) =>
                        item.id === el.id && item.points
                          ? {
                              ...item,
                              points: item.points.map((val, idx) => (idx % 2 === 0 ? val + dx : val + dy)),
                            }
                          : item
                      )
                    );
                    e.target.position({ x: 0, y: 0 });
                    if (onCommitHistory) onCommitHistory();
                  }}
                />
              );
            }

            if (el.type === 'text') {
              return (
                <KonvaText
                  key={el.id}
                  id={el.id}
                  x={el.x}
                  y={el.y}
                  text={el.text || ''}
                  fontSize={el.fontSize || 20}
                  fontFamily={el.fontFamily || 'sans-serif'}
                  fill={el.fill || el.stroke}
                  opacity={el.opacity}
                  draggable={activeTool === 'select'}
                  onClick={() => setSelectedId(el.id)}
                  onTap={() => setSelectedId(el.id)}
                  onDblClick={() => {
                    setEditingTextId(el.id);
                    setEditingTextValue(el.text || '');
                    setEditingTextPos({
                      x: el.x * viewport.scale + viewport.x,
                      y: el.y * viewport.scale + viewport.y,
                    });
                  }}
                  onDragEnd={(e) => {
                    setElements((prev) =>
                      prev.map((item) =>
                        item.id === el.id ? { ...item, x: e.target.x(), y: e.target.y() } : item
                      )
                    );
                    if (onCommitHistory) onCommitHistory();
                  }}
                />
              );
            }

            if (el.type === 'image') {
              return (
                <URLImage
                  key={el.id}
                  element={el}
                  isSelected={isSelected}
                  onSelect={() => setSelectedId(el.id)}
                  onChange={(newAttrs: any) => {
                    setElements((prev) =>
                      prev.map((item) => (item.id === el.id ? { ...item, ...newAttrs } : item))
                    );
                    if (onCommitHistory) onCommitHistory();
                  }}
                />
              );
            }

            return null;
          })}

          {/* Transformer for Selection tool */}
          <Transformer
            ref={transformerRef}
            borderStroke="#c2410c"
            borderStrokeWidth={1.5}
            borderDash={[4, 4]}
            anchorStroke="#c2410c"
            anchorFill="#ffffff"
            anchorSize={8}
            anchorCornerRadius={2}
            boundBoxFunc={(oldBox, newBox) => {
              if (Math.abs(newBox.width) < 10 || Math.abs(newBox.height) < 10) {
                return oldBox;
              }
              return newBox;
            }}
          />
        </Layer>
      </Stage>

      {/* Inline Text Editor Overlay */}
      {editingTextId && editingTextPos && (
        <textarea
          value={editingTextValue}
          onChange={(e) => setEditingTextValue(e.target.value)}
          onBlur={handleTextEditSubmit}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleTextEditSubmit();
            }
          }}
          autoFocus
          className="absolute z-30 p-1.5 font-sans text-xl bg-[var(--color-card)] border border-[var(--color-accent)] rounded-lg outline-none ring-2 ring-[var(--color-focus)]/30 resize-none shadow-popover text-[var(--color-ink)]"
          style={{
            left: `${editingTextPos.x}px`,
            top: `${editingTextPos.y}px`,
            minWidth: '160px',
            minHeight: '44px',
          }}
        />
      )}
    </div>
  );
};
