import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { 
  Stage, 
  Layer, 
  Group,
  Rect, 
  Circle, 
  Line, 
  Arrow, 
  Star,
  Text as KonvaText, 
  Image as KonvaImage, 
  Transformer 
} from 'react-konva';
import { TextFormattingBar } from './TextFormattingBar';
import { elementBox } from '../lib/board';
import type { CanvasElement, ToolType, CanvasViewport } from '../types/canvas';

// Shape Connector Dot Point Definition
export interface ConnectorPoint {
  id: string;
  shapeId: string;
  x: number;
  y: number;
  direction: 'top' | 'right' | 'bottom' | 'left';
}

// Get canonical local coordinates for the 4 cardinal connection points of each shape type
export const getShapeLocalPoints = (el: CanvasElement): { lx: number; ly: number; dir: 'top' | 'right' | 'bottom' | 'left' }[] => {
  const w = el.width || (el.type === 'sticky' ? 140 : 100);
  const h = el.height || (el.type === 'sticky' ? 140 : 100);

  if (el.type === 'rect' || el.type === 'sticky') {
    return [
      { lx: w / 2, ly: 0, dir: 'top' },
      { lx: w, ly: h / 2, dir: 'right' },
      { lx: w / 2, ly: h, dir: 'bottom' },
      { lx: 0, ly: h / 2, dir: 'left' },
    ];
  }

  if (el.type === 'circle') {
    const radiusX = Math.abs(w / 2);
    const radiusY = Math.abs(h / 2);
    const r = Math.max(radiusX, radiusY);
    // In Konva Circle, center is at local (0, 0)
    return [
      { lx: 0, ly: -r, dir: 'top' },
      { lx: r, ly: 0, dir: 'right' },
      { lx: 0, ly: r, dir: 'bottom' },
      { lx: -r, ly: 0, dir: 'left' },
    ];
  }

  if (el.type === 'diamond') {
    return [
      { lx: w / 2, ly: 0, dir: 'top' },
      { lx: w, ly: h / 2, dir: 'right' },
      { lx: w / 2, ly: h, dir: 'bottom' },
      { lx: 0, ly: h / 2, dir: 'left' },
    ];
  }

  if (el.type === 'hexagon') {
    return [
      { lx: w / 2, ly: 0, dir: 'top' },
      { lx: w, ly: h / 2, dir: 'right' },
      { lx: w / 2, ly: h, dir: 'bottom' },
      { lx: 0, ly: h / 2, dir: 'left' },
    ];
  }

  if (el.type === 'parallelogram') {
    return [
      { lx: w * 0.6, ly: 0, dir: 'top' },
      { lx: w * 0.9, ly: h / 2, dir: 'right' },
      { lx: w * 0.4, ly: h, dir: 'bottom' },
      { lx: w * 0.1, ly: h / 2, dir: 'left' },
    ];
  }

  if (el.type === 'triangle') {
    return [
      { lx: w / 2, ly: 0, dir: 'top' },
      { lx: w, ly: h, dir: 'right' },
      { lx: w / 2, ly: h, dir: 'bottom' },
      { lx: 0, ly: h, dir: 'left' },
    ];
  }

  if (el.type === 'star') {
    const r = Math.max(Math.abs(w / 2), 10);
    // In Konva Star, center is at local (0, 0)
    return [
      { lx: 0, ly: -r, dir: 'top' },
      { lx: r, ly: 0, dir: 'right' },
      { lx: 0, ly: r, dir: 'bottom' },
      { lx: -r, ly: 0, dir: 'left' },
    ];
  }

  return [];
};

// Compute the 4 cardinal connection dots with exact Konva transform matrix precision
export const getShapeConnectors = (el: CanvasElement, stage?: any): ConnectorPoint[] => {
  const localPoints = getShapeLocalPoints(el);
  if (localPoints.length === 0) return [];

  // 1. If mounted in Konva Stage, query the node's live transform matrix directly
  if (stage) {
    const node = stage.findOne('#' + el.id);
    if (node) {
      const tr = node.getTransform();
      return localPoints.map((p) => {
        const pt = tr.point({ x: p.lx, y: p.ly });
        return {
          id: `${el.id}-${p.dir}`,
          shapeId: el.id,
          x: pt.x,
          y: pt.y,
          direction: p.dir,
        };
      });
    }
  }

  // 2. Exact mathematical transform fallback
  const scaleX = el.scaleX ?? 1;
  const scaleY = el.scaleY ?? 1;
  const rotation = el.rotation || 0;
  const rad = (rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const isCenterOrigin = el.type === 'circle' || el.type === 'star';
  const nodeX = isCenterOrigin ? el.x + (el.width || 0) / 2 : el.x;
  const nodeY = isCenterOrigin ? el.y + (el.height || 0) / 2 : el.y;

  return localPoints.map((p) => {
    const sx = p.lx * scaleX;
    const sy = p.ly * scaleY;
    const rx = sx * cos - sy * sin;
    const ry = sx * sin + sy * cos;
    return {
      id: `${el.id}-${p.dir}`,
      shapeId: el.id,
      x: nodeX + rx,
      y: nodeY + ry,
      direction: p.dir,
    };
  });
};

// Find the closest connector point within magnetic threshold
export const findNearestConnector = (
  pt: { x: number; y: number },
  elements: CanvasElement[],
  excludeShapeId?: string,
  threshold = 28,
  stage?: any
): ConnectorPoint | null => {
  let closest: ConnectorPoint | null = null;
  let minDist = threshold;

  for (const el of elements) {
    if (excludeShapeId && el.id === excludeShapeId) continue;
    if (!['rect', 'circle', 'diamond', 'triangle', 'star', 'sticky', 'hexagon', 'parallelogram'].includes(el.type)) continue;

    const connectors = getShapeConnectors(el, stage);
    for (const c of connectors) {
      const dist = Math.hypot(pt.x - c.x, pt.y - c.y);
      if (dist < minDist) {
        minDist = dist;
        closest = c;
      }
    }
  }

  return closest;
};

interface KonvaCanvasProps {
  elements: CanvasElement[];
  setElements: (elements: CanvasElement[] | ((prev: CanvasElement[]) => CanvasElement[])) => void;
  selectedIds: string[];
  setSelectedIds: (ids: string[] | ((prev: string[]) => string[])) => void;
  activeTool: ToolType;
  setActiveTool: (tool: ToolType) => void;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  opacity: number;
  dash?: number[];
  snap?: boolean;
  viewport: CanvasViewport;
  setViewport: (vp: CanvasViewport | ((prev: CanvasViewport) => CanvasViewport)) => void;
  onCommitHistory?: () => void;
  stageRef: React.RefObject<any>;
}

// Normalizer for elements (converts legacy absolute-points line/arrow to local x,y + relative points)
export const normalizeElement = (el: CanvasElement): CanvasElement => {
  if (
    (el.type === 'arrow' || el.type === 'line' || el.type === 'pencil' || el.type === 'highlighter') &&
    el.x === 0 &&
    el.y === 0 &&
    el.points &&
    el.points.length >= 2 &&
    (el.points[0] !== 0 || el.points[1] !== 0)
  ) {
    const startX = el.points[0];
    const startY = el.points[1];
    return {
      ...el,
      x: startX,
      y: startY,
      points: el.points.map((val, idx) => (idx % 2 === 0 ? val - startX : val - startY)),
    };
  }
  return el;
};

const GRID = 24;
const toGrid = (v: number) => Math.round(v / GRID) * GRID;

// Helper to render HTMLImage in Konva
const URLImage = ({
  element,
  isSelected,
  onSelect,
  onDragStart,
  onDragMove,
  onDragEnd,
  onChange,
}: any) => {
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
      draggable={isSelected && !element.locked}
      onClick={onSelect}
      onTap={onSelect}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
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
  selectedIds,
  setSelectedIds,
  activeTool,
  setActiveTool,
  strokeColor,
  fillColor,
  strokeWidth,
  opacity,
  dash,
  snap,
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
  const [editingFontSize, setEditingFontSize] = useState<number>(20);
  const [editingFontStyle, setEditingFontStyle] = useState<string>('normal');
  const [editingAlign, setEditingAlign] = useState<'left' | 'center' | 'right'>('left');
  const [editingFontFamily, setEditingFontFamily] = useState<string>('sans-serif');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Marquee selection box state
  const [selectionBox, setSelectionBox] = useState<{
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
  } | null>(null);

  const transformerRef = useRef<any>(null);
  const dragStartMapRef = useRef<Map<string, { x: number; y: number }>>(new Map());

  // Shape connection dots state
  const [hoveredShapeId, setHoveredShapeId] = useState<string | null>(null);
  const [hoveredConnectorId, setHoveredConnectorId] = useState<string | null>(null);
  const [snapTargetPoint, setSnapTargetPoint] = useState<ConnectorPoint | null>(null);
  const [isDraggingConnector, setIsDraggingConnector] = useState(false);
  const connectorDragRef = useRef<{ sourceShapeId: string; connector: ConnectorPoint } | null>(null);
  const drawingStartShapeIdRef = useRef<string | null>(null);

  const [transformTick, setTransformTick] = useState(0);
  // Laser trail: shown while pointing, never saved.
  const [laser, setLaser] = useState<number[]>([]);
  const laserOn = useRef(false);
  const laserTimer = useRef(0);

  // Compute visible connector points
  const visibleConnectorPoints = useMemo(() => {
    const result: ConnectorPoint[] = [];
    const relevantTypes = ['rect', 'circle', 'diamond', 'triangle', 'star', 'sticky', 'hexagon', 'parallelogram'];
    const showAll = activeTool === 'arrow' || activeTool === 'line' || isDraggingConnector;
    const stage = stageRef.current;

    for (const el of elements) {
      if (!relevantTypes.includes(el.type)) continue;
      const isSelected = selectedIds.includes(el.id);
      const isHovered = hoveredShapeId === el.id;

      if (showAll || isSelected || isHovered) {
        result.push(...getShapeConnectors(el, stage));
      }
    }
    return result;
  }, [elements, selectedIds, hoveredShapeId, activeTool, isDraggingConnector, transformTick]);

  // Automatically normalize any legacy elements once on load
  useEffect(() => {
    let hasLegacy = false;
    const normalized = elements.map((el) => {
      const fixed = normalizeElement(el);
      if (fixed !== el) hasLegacy = true;
      return fixed;
    });
    if (hasLegacy) {
      setElements(normalized);
    }
  }, [elements, setElements]);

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
    if (selectedIds.length > 0 && activeTool === 'select') {
      const stage = stageRef.current;
      if (stage) {
        const nodes = selectedIds
          .filter((id) => !elements.find((el) => el.id === id)?.locked)
          .map((id) => stage.findOne('#' + id))
          .filter(Boolean);

        if (nodes.length > 0) {
          transformerRef.current.nodes(nodes);
          transformerRef.current.getLayer()?.batchDraw();
          return;
        }
      }
    }
    transformerRef.current.nodes([]);
    transformerRef.current.getLayer()?.batchDraw();
  }, [selectedIds, activeTool, elements, stageRef]);

  // Transform coordinates from screen to canvas space
  const getCanvasPoint = useCallback(
    (stage: any) => {
      const pointer = stage.getPointerPosition();
      if (!pointer) return { x: 0, y: 0 };
      const x = (pointer.x - viewport.x) / viewport.scale;
      const y = (pointer.y - viewport.y) / viewport.scale;
      const free = ['select', 'pan', 'pencil', 'highlighter', 'laser', 'eraser'].includes(activeTool);
      return snap && !free ? { x: toGrid(x), y: toGrid(y) } : { x, y };
    },
    [viewport, snap, activeTool]
  );

  // Helper to calculate shape origin accounting for centered shapes
  const getShapeOrigin = (node: any, item: CanvasElement) => {
    if (item.type === 'circle' || item.type === 'star') {
      return {
        x: node.x() - (item.width || 0) / 2,
        y: node.y() - (item.height || 0) / 2,
      };
    }
    return {
      x: node.x(),
      y: node.y(),
    };
  };

  // Select element with group awareness & Shift-toggle
  const handleSelectElement = useCallback(
    (targetId: string, isShift: boolean) => {
      if (activeTool !== 'select') return;
      const target = elements.find((el) => el.id === targetId);
      if (!target) return;

      // Group elements belong together
      const groupIds = target.groupId
        ? elements.filter((el) => el.groupId === target.groupId).map((el) => el.id)
        : [target.id];

      if (isShift) {
        const allPresent = groupIds.every((id) => selectedIds.includes(id));
        if (allPresent) {
          setSelectedIds((prev) => prev.filter((id) => !groupIds.includes(id)));
        } else {
          setSelectedIds((prev) => Array.from(new Set([...prev, ...groupIds])));
        }
      } else {
        setSelectedIds(groupIds);
      }
    },
    [elements, selectedIds, activeTool, setSelectedIds]
  );

  // Multi-element dragging handlers
  const handleShapeDragStart = (_e: any, draggedEl: CanvasElement) => {
    let currentSelectedIds = selectedIds;
    if (!selectedIds.includes(draggedEl.id)) {
      const groupIds = draggedEl.groupId
        ? elements.filter((item) => item.groupId === draggedEl.groupId).map((item) => item.id)
        : [draggedEl.id];
      setSelectedIds(groupIds);
      currentSelectedIds = groupIds;
    }

    const inside = new Set<string>();
    elements
      .filter((frame) => frame.type === 'frame' && currentSelectedIds.includes(frame.id))
      .forEach((frame) => {
        elements.forEach((item) => {
          const box = elementBox(item);
          const cx = box.x + box.width / 2;
          const cy = box.y + box.height / 2;
          if (cx > frame.x && cx < frame.x + (frame.width ?? 0) && cy > frame.y && cy < frame.y + (frame.height ?? 0)) inside.add(item.id);
        });
      });

    const newMap = new Map<string, { x: number; y: number }>();
    elements.forEach((item) => {
      if ((currentSelectedIds.includes(item.id) || inside.has(item.id)) && !item.locked) {
        newMap.set(item.id, {
          x: item.x,
          y: item.y,
        });
      }
    });
    dragStartMapRef.current = newMap;
  };

  const handleShapeDragMove = (e: any, draggedEl: CanvasElement) => {
    const startData = dragStartMapRef.current.get(draggedEl.id);
    if (!startData) return;

    const isCenterShape = draggedEl.type === 'circle' || draggedEl.type === 'star';
    const offsetX = isCenterShape ? (draggedEl.width || 0) / 2 : 0;
    const offsetY = isCenterShape ? (draggedEl.height || 0) / 2 : 0;

    const dx = e.target.x() - (startData.x + offsetX);
    const dy = e.target.y() - (startData.y + offsetY);

    const stage = stageRef.current;
    if (!stage) return;

    dragStartMapRef.current.forEach((otherStart, otherId) => {
      if (otherId === draggedEl.id) return;
      const otherNode = stage.findOne('#' + otherId);
      if (!otherNode) return;

      const otherEl = elements.find((item) => item.id === otherId);
      if (!otherEl) return;

      const otherIsCenter = otherEl.type === 'circle' || otherEl.type === 'star';
      const otherOffX = otherIsCenter ? (otherEl.width || 0) / 2 : 0;
      const otherOffY = otherIsCenter ? (otherEl.height || 0) / 2 : 0;

      otherNode.position({
        x: otherStart.x + otherOffX + dx,
        y: otherStart.y + otherOffY + dy,
      });
    });

    setTransformTick((t) => t + 1);
    transformerRef.current?.update();
  };

  const handleShapeDragEnd = (e: any, draggedEl: CanvasElement) => {
    const startData = dragStartMapRef.current.get(draggedEl.id);
    if (!startData) {
      dragStartMapRef.current.clear();
      return;
    }

    const isCenterShape = draggedEl.type === 'circle' || draggedEl.type === 'star';
    const offsetX = isCenterShape ? (draggedEl.width || 0) / 2 : 0;
    const offsetY = isCenterShape ? (draggedEl.height || 0) / 2 : 0;

    let dx = e.target.x() - (startData.x + offsetX);
    let dy = e.target.y() - (startData.y + offsetY);
    if (snap) {
      dx = toGrid(startData.x + dx) - startData.x;
      dy = toGrid(startData.y + dy) - startData.y;
      // Move the nodes too: an unchanged position would not be re-applied by React.
      dragStartMapRef.current.forEach((start, id) => {
        const item = elements.find((el) => el.id === id);
        const centred = item?.type === 'circle' || item?.type === 'star';
        stageRef.current?.findOne('#' + id)?.position({
          x: start.x + dx + (centred ? (item?.width || 0) / 2 : 0),
          y: start.y + dy + (centred ? (item?.height || 0) / 2 : 0),
        });
      });
    }

    const movedIds = new Set(dragStartMapRef.current.keys());

    setElements((prev) =>
      prev.map((item) => {
        if (!movedIds.has(item.id)) return item;
        const initial = dragStartMapRef.current.get(item.id);
        if (!initial) return item;

        return {
          ...item,
          x: initial.x + dx,
          y: initial.y + dy,
        };
      })
    );

    dragStartMapRef.current.clear();
    if (onCommitHistory) onCommitHistory();
  };

  const handleShapeTransformEnd = (e: any, el: CanvasElement) => {
    const node = e.target;
    const origin = getShapeOrigin(node, el);
    setElements((prev) =>
      prev.map((item) =>
        item.id === el.id
          ? {
              ...item,
              x: origin.x,
              y: origin.y,
              rotation: node.rotation(),
              scaleX: node.scaleX(),
              scaleY: node.scaleY(),
            }
          : item
      )
    );
    if (onCommitHistory) onCommitHistory();
  };

  // Start dragging an arrow from a shape connector dot
  const handleConnectorMouseDown = (cp: ConnectorPoint) => {
    setIsDrawing(false);
    setIsDraggingConnector(true);
    connectorDragRef.current = { sourceShapeId: cp.shapeId, connector: cp };

    const newId = 'arrow_' + Date.now();
    const newArrow: CanvasElement = {
      id: newId,
      type: 'arrow',
      x: cp.x,
      y: cp.y,
      points: [0, 0, 0, 0],
      stroke: strokeColor || '#1e293b',
      fill: strokeColor || '#1e293b',
      strokeWidth: Math.max(2, strokeWidth),
      dash,
      opacity: 1,
    };
    setElements((prev) => [...prev, newArrow]);
    setSelectedIds([newId]);
  };

  // Mouse Down / Touch Start
  const handleMouseDown = (e: any) => {
    const stage = stageRef.current;
    if (!stage) return;

    if (e.evt.button === 2) return;

    // Pan mode or middle click or spacebar
    if (activeTool === 'pan' || e.evt.button === 1 || e.evt.spaceKey) {
      return;
    }

    const clickedOnEmpty = e.target === stage;
    const pt = getCanvasPoint(stage);

    if (activeTool === 'laser') {
      window.clearTimeout(laserTimer.current);
      laserOn.current = true;
      setLaser([pt.x, pt.y]);
      return;
    }

    if (activeTool === 'select') {
      if (clickedOnEmpty) {
        if (!e.evt.shiftKey) {
          setSelectedIds([]);
        }
        setSelectionBox({
          startX: pt.x,
          startY: pt.y,
          currentX: pt.x,
          currentY: pt.y,
        });
      }
      return;
    }

    if (activeTool === 'eraser') {
      if (!clickedOnEmpty && e.target.id()) {
        const clickedId = e.target.id();
        const clickedEl = elements.find((item) => item.id === clickedId);
        if (clickedEl?.locked) return;
        const toRemoveIds = clickedEl?.groupId
          ? elements.filter((item) => item.groupId === clickedEl.groupId && !item.locked).map((item) => item.id)
          : [clickedId];

        setElements((prev) => prev.filter((el) => !toRemoveIds.includes(el.id)));
        setSelectedIds((prev) => prev.filter((id) => !toRemoveIds.includes(id)));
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
        fontSize: 20,
        fontFamily: 'sans-serif',
        fontStyle: 'normal',
        align: 'left',
        stroke: strokeColor,
        fill: strokeColor,
        strokeWidth: 1,
        opacity,
      };
      setElements((prev) => [...prev, newElement]);
      setSelectedIds([newId]);
      setActiveTool('select');
      setEditingTextId(newId);
      setEditingTextValue('Type text here');
      setEditingFontSize(20);
      setEditingFontStyle('normal');
      setEditingAlign('left');
      setEditingFontFamily('sans-serif');
      setEditingTextPos({
        x: pt.x * viewport.scale + viewport.x,
        y: pt.y * viewport.scale + viewport.y,
      });
      if (onCommitHistory) onCommitHistory();
      return;
    }

    if (activeTool === 'sticky') {
      const newId = 'sticky_' + Date.now();
      const newElement: CanvasElement = {
        id: newId,
        type: 'sticky',
        x: pt.x,
        y: pt.y,
        width: 140,
        height: 140,
        text: 'Note...',
        fontSize: 15,
        fontFamily: 'sans-serif',
        fontStyle: 'normal',
        align: 'left',
        stroke: '#ca8a04',
        fill: fillColor === 'transparent' ? '#fef08a' : fillColor,
        strokeWidth: 1,
        opacity: 0.95,
      };
      setElements((prev) => [...prev, newElement]);
      setSelectedIds([newId]);
      setActiveTool('select');
      setEditingTextId(newId);
      setEditingTextValue('Note...');
      setEditingFontSize(15);
      setEditingFontStyle('normal');
      setEditingAlign('left');
      setEditingFontFamily('sans-serif');
      setEditingTextPos({
        x: pt.x * viewport.scale + viewport.x + 10,
        y: pt.y * viewport.scale + viewport.y + 10,
      });
      if (onCommitHistory) onCommitHistory();
      return;
    }

    setIsDrawing(true);
    const newId = 'shape_' + Date.now();

    let newEl: CanvasElement;
    if (activeTool === 'frame') {
      newEl = {
        id: newId,
        type: 'frame',
        x: pt.x,
        y: pt.y,
        width: 1,
        height: 1,
        text: `Frame ${elements.filter((el) => el.type === 'frame').length + 1}`,
        stroke: '#94a3b8',
        fill: '',
        strokeWidth: 2,
        opacity: 1,
      };
    } else if (activeTool === 'rect') {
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
    } else if (activeTool === 'triangle') {
      newEl = {
        id: newId,
        type: 'triangle',
        x: pt.x,
        y: pt.y,
        width: 1,
        height: 1,
        points: [0, 0, 0, 0, 0, 0],
        stroke: strokeColor,
        fill: fillColor === 'transparent' ? '' : fillColor,
        strokeWidth,
        opacity,
      };
    } else if (activeTool === 'star') {
      newEl = {
        id: newId,
        type: 'star',
        x: pt.x,
        y: pt.y,
        width: 1,
        height: 1,
        stroke: strokeColor,
        fill: fillColor === 'transparent' ? '' : fillColor,
        strokeWidth,
        opacity,
      };
    } else if (activeTool === 'diamond' || activeTool === 'hexagon' || activeTool === 'parallelogram') {
      newEl = {
        id: newId,
        type: activeTool,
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
    } else if (activeTool === 'arrow' || activeTool === 'line') {
      const startSnap = findNearestConnector(pt, elements, undefined, 26, stageRef.current);
      const startX = startSnap ? startSnap.x : pt.x;
      const startY = startSnap ? startSnap.y : pt.y;
      drawingStartShapeIdRef.current = startSnap ? startSnap.shapeId : null;

      newEl = {
        id: newId,
        type: activeTool,
        x: startX,
        y: startY,
        points: [0, 0, 0, 0],
        stroke: strokeColor,
        fill: activeTool === 'arrow' ? strokeColor : fillColor,
        strokeWidth,
        opacity,
      };
    } else if (activeTool === 'highlighter') {
      newEl = {
        id: newId,
        type: 'highlighter',
        x: pt.x,
        y: pt.y,
        points: [0, 0],
        stroke: strokeColor || '#f59e0b',
        fill: 'transparent',
        strokeWidth: 16,
        opacity: 0.4,
      };
    } else {
      // pencil
      newEl = {
        id: newId,
        type: 'pencil',
        x: pt.x,
        y: pt.y,
        points: [0, 0],
        stroke: strokeColor,
        fill: 'transparent',
        strokeWidth,
        opacity,
      };
    }

    if (newEl.type !== 'pencil' && newEl.type !== 'highlighter') newEl.dash = dash;
    setElements((prev) => [...prev, newEl]);
    setSelectedIds([newId]);
  };

  // Mouse Move / Touch Move
  const handleMouseMove = (_e?: any) => {
    const stage = stageRef.current;
    if (!stage) return;

    const pt = getCanvasPoint(stage);

    if (laserOn.current) {
      setLaser((prev) => [...prev.slice(-80), pt.x, pt.y]);
      return;
    }

    // Connector drag mode (dragging an arrow starting from a shape dot connector)
    if (isDraggingConnector && connectorDragRef.current) {
      const snapTarget = findNearestConnector(pt, elements, connectorDragRef.current.sourceShapeId, 26, stageRef.current);
      setSnapTargetPoint(snapTarget);
      const targetX = snapTarget ? snapTarget.x : pt.x;
      const targetY = snapTarget ? snapTarget.y : pt.y;

      setElements((prev) => {
        if (prev.length === 0) return prev;
        const last = { ...prev[prev.length - 1] };
        if (last.type === 'arrow' || last.type === 'line') {
          last.points = [0, 0, targetX - last.x, targetY - last.y];
        }
        return [...prev.slice(0, -1), last];
      });
      return;
    }

    // Marquee selection drag
    if (selectionBox) {
      setSelectionBox((prev) => (prev ? { ...prev, currentX: pt.x, currentY: pt.y } : null));
      return;
    }

    if (!isDrawing) return;

    setElements((prev) => {
      if (prev.length === 0) return prev;
      const last = { ...prev[prev.length - 1] };

      if (last.type === 'rect' || last.type === 'frame') {
        last.width = pt.x - last.x;
        last.height = pt.y - last.y;
      } else if (last.type === 'circle') {
        const radius = Math.sqrt(Math.pow(pt.x - last.x, 2) + Math.pow(pt.y - last.y, 2));
        last.width = radius * 2;
        last.height = radius * 2;
      } else if (last.type === 'triangle') {
        const w = pt.x - last.x;
        const h = pt.y - last.y;
        last.width = Math.abs(w);
        last.height = Math.abs(h);
        last.points = [
          w / 2, 0,
          w, h,
          0, h
        ];
      } else if (last.type === 'star') {
        const radius = Math.sqrt(Math.pow(pt.x - last.x, 2) + Math.pow(pt.y - last.y, 2));
        last.width = radius * 2;
        last.height = radius * 2;
      } else if (last.type === 'hexagon' || last.type === 'parallelogram') {
        const w = pt.x - last.x;
        const h = pt.y - last.y;
        last.width = Math.abs(w);
        last.height = Math.abs(h);
        last.points = last.type === 'hexagon'
          ? [w * 0.25, 0, w * 0.75, 0, w, h / 2, w * 0.75, h, w * 0.25, h, 0, h / 2]
          : [w * 0.2, 0, w, 0, w * 0.8, h, 0, h];
      } else if (last.type === 'diamond') {
        const w = pt.x - last.x;
        const h = pt.y - last.y;
        last.width = Math.abs(w);
        last.height = Math.abs(h);
        last.points = [
          w / 2, 0,
          w, h / 2,
          w / 2, h,
          0, h / 2
        ];
      } else if (last.type === 'arrow' || last.type === 'line') {
        const snapTarget = findNearestConnector(pt, elements, drawingStartShapeIdRef.current || undefined, 26, stageRef.current);
        setSnapTargetPoint(snapTarget);
        const targetX = snapTarget ? snapTarget.x : pt.x;
        const targetY = snapTarget ? snapTarget.y : pt.y;
        last.points = [0, 0, targetX - last.x, targetY - last.y];
      } else if (last.type === 'pencil' || last.type === 'highlighter') {
        if (last.points) {
          last.points = [...last.points, pt.x - last.x, pt.y - last.y];
        }
      }

      return [...prev.slice(0, -1), last];
    });
  };

  // Mouse Up / Touch End
  const handleMouseUp = (e: any) => {
    if (laserOn.current) {
      laserOn.current = false;
      laserTimer.current = window.setTimeout(() => setLaser([]), 600);
      return;
    }
    // Finish connector drag
    if (isDraggingConnector) {
      setIsDraggingConnector(false);
      connectorDragRef.current = null;
      setSnapTargetPoint(null);
      setHoveredConnectorId(null);

      // If arrow was barely dragged, discard it
      setElements((prev) => {
        if (prev.length === 0) return prev;
        const last = prev[prev.length - 1];
        if (last.type === 'arrow' && last.points) {
          const dx = last.points[2] || 0;
          const dy = last.points[3] || 0;
          if (Math.hypot(dx, dy) < 8) {
            return prev.slice(0, -1);
          }
        }
        return prev;
      });

      setActiveTool('select');
      if (onCommitHistory) onCommitHistory();
      return;
    }

    // Process Marquee selection box on mouse up
    if (selectionBox) {
      const minX = Math.min(selectionBox.startX, selectionBox.currentX);
      const maxX = Math.max(selectionBox.startX, selectionBox.currentX);
      const minY = Math.min(selectionBox.startY, selectionBox.currentY);
      const maxY = Math.max(selectionBox.startY, selectionBox.currentY);
      const width = maxX - minX;
      const height = maxY - minY;

      if (width > 4 || height > 4) {
        const intersectedIds: string[] = [];

        elements.forEach((el) => {
          let elMinX = el.x;
          let elMinY = el.y;
          let elMaxX = el.x + (el.width || 0);
          let elMaxY = el.y + (el.height || 0);

          if (el.points && el.points.length >= 2) {
            const pxs: number[] = [];
            const pys: number[] = [];
            for (let i = 0; i < el.points.length; i += 2) {
              pxs.push(el.x + el.points[i]);
              pys.push(el.y + el.points[i + 1]);
            }
            elMinX = Math.min(...pxs);
            elMaxX = Math.max(...pxs);
            elMinY = Math.min(...pys);
            elMaxY = Math.max(...pys);
          }

          // AABB bounding box intersection
          const overlaps = !(elMaxX < minX || elMinX > maxX || elMaxY < minY || elMinY > maxY);
          const contained = elMinX >= minX && elMaxX <= maxX && elMinY >= minY && elMaxY <= maxY;
          if (el.type === 'frame' ? contained : overlaps) {
            intersectedIds.push(el.id);
          }
        });

        // Expand to include entire groups if any member was caught in marquee
        const finalSelected = new Set(e.evt?.shiftKey ? selectedIds : []);
        intersectedIds.forEach((id) => {
          const el = elements.find((item) => item.id === id);
          if (el && el.groupId) {
            elements.filter((item) => item.groupId === el.groupId).forEach((item) => finalSelected.add(item.id));
          } else {
            finalSelected.add(id);
          }
        });

        setSelectedIds(Array.from(finalSelected));
      }
      setSelectionBox(null);
    }

    if (isDrawing) {
      setIsDrawing(false);
      setElements((prev) => {
        const last = prev[prev.length - 1];
        if (last?.type !== 'frame') return prev;
        const w = last.width ?? 0;
        const h = last.height ?? 0;
        const frame = {
          ...last,
          x: Math.min(last.x, last.x + w),
          y: Math.min(last.y, last.y + h),
          width: Math.max(Math.abs(w), 120),
          height: Math.max(Math.abs(h), 80),
        };
        return [frame, ...prev.slice(0, -1)];
      });
      setSnapTargetPoint(null);
      drawingStartShapeIdRef.current = null;
      // Auto-switch back to select tool after creating shape
      if (activeTool !== 'pencil' && activeTool !== 'highlighter' && activeTool !== 'eraser') {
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

  const handleApplyHeading = (level: 1 | 2 | 3 | 0) => {
    let size = 16;
    let style = 'normal';
    if (level === 1) {
      size = 32;
      style = 'bold';
    } else if (level === 2) {
      size = 24;
      style = 'bold';
    } else if (level === 3) {
      size = 20;
      style = 'bold';
    }

    setEditingFontSize(size);
    setEditingFontStyle(style);
    if (editingTextId) {
      setElements((prev) =>
        prev.map((el) =>
          el.id === editingTextId
            ? { ...el, fontSize: size, fontStyle: style }
            : el
        )
      );
    }
  };

  const handleApplyList = (type: 'bullet' | 'number' | 'check') => {
    const text = editingTextValue;
    const lines = text.split('\n');

    let newLines: string[] = [];
    if (type === 'bullet') {
      const allBullets = lines.every((l) => l.startsWith('• '));
      if (allBullets) {
        newLines = lines.map((l) => l.replace(/^•\s*/, ''));
      } else {
        newLines = lines.map((l) => {
          const cleaned = l.replace(/^(\d+\.|\•|\[[ xX]?\])\s*/, '');
          return `• ${cleaned}`;
        });
      }
    } else if (type === 'number') {
      const allNumbers = lines.every((l, i) => l.startsWith(`${i + 1}. `));
      if (allNumbers) {
        newLines = lines.map((l) => l.replace(/^\d+\.\s*/, ''));
      } else {
        newLines = lines.map((l, i) => {
          const cleaned = l.replace(/^(\d+\.|\•|\[[ xX]?\])\s*/, '');
          return `${i + 1}. ${cleaned}`;
        });
      }
    } else if (type === 'check') {
      const allCheck = lines.every((l) => /^\[([ xX]?)\]\s/.test(l));
      if (allCheck) {
        newLines = lines.map((l) => l.replace(/^\[([ xX]?)\]\s*/, ''));
      } else {
        newLines = lines.map((l) => {
          const cleaned = l.replace(/^(\d+\.|\•|\[[ xX]?\])\s*/, '');
          return `[ ] ${cleaned}`;
        });
      }
    }

    const newVal = newLines.join('\n');
    setEditingTextValue(newVal);
    if (editingTextId) {
      setElements((prev) =>
        prev.map((el) => (el.id === editingTextId ? { ...el, text: newVal } : el))
      );
    }
  };

  const handleSetFontStyle = (style: string) => {
    setEditingFontStyle(style);
    if (editingTextId) {
      setElements((prev) =>
        prev.map((el) => (el.id === editingTextId ? { ...el, fontStyle: style } : el))
      );
    }
  };

  const handleSetAlign = (newAlign: 'left' | 'center' | 'right') => {
    setEditingAlign(newAlign);
    if (editingTextId) {
      setElements((prev) =>
        prev.map((el) => (el.id === editingTextId ? { ...el, align: newAlign } : el))
      );
    }
  };

  const handleSetFontFamily = (family: string) => {
    setEditingFontFamily(family);
    if (editingTextId) {
      setElements((prev) =>
        prev.map((el) => (el.id === editingTextId ? { ...el, fontFamily: family } : el))
      );
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    let val = e.target.value;

    // Markdown typing shorthands
    if (val.startsWith('# ')) {
      handleApplyHeading(1);
      val = val.substring(2);
    } else if (val.startsWith('## ')) {
      handleApplyHeading(2);
      val = val.substring(3);
    } else if (val.startsWith('### ')) {
      handleApplyHeading(3);
      val = val.substring(4);
    } else if (val.startsWith('- ') || val.startsWith('* ')) {
      val = '• ' + val.substring(2);
    } else if (val.startsWith('[] ') || val.startsWith('[ ] ')) {
      val = '[ ] ' + val.replace(/^\[\s?\]\s?/, '');
    }

    setEditingTextValue(val);
    if (editingTextId) {
      setElements((prev) =>
        prev.map((el) => (el.id === editingTextId ? { ...el, text: val } : el))
      );
    }
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
      e.preventDefault();
      handleTextEditSubmit();
      return;
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      const textarea = e.currentTarget;
      const val = textarea.value;
      const cursor = textarea.selectionStart;
      const beforeCursor = val.substring(0, cursor);
      const afterCursor = val.substring(cursor);
      const currentLine = beforeCursor.split('\n').pop() || '';

      // Auto-continue bullet list
      if (/^[•\-\*]\s/.test(currentLine)) {
        e.preventDefault();
        if (currentLine.trim() === '•' || currentLine.trim() === '-' || currentLine.trim() === '*') {
          const lines = beforeCursor.split('\n');
          lines[lines.length - 1] = '';
          const newVal = lines.join('\n') + afterCursor;
          setEditingTextValue(newVal);
          setTimeout(() => {
            if (textareaRef.current) {
              textareaRef.current.selectionStart = textareaRef.current.selectionEnd = cursor - currentLine.length;
            }
          }, 0);
        } else {
          const insert = '\n• ';
          const newVal = beforeCursor + insert + afterCursor;
          setEditingTextValue(newVal);
          setTimeout(() => {
            if (textareaRef.current) {
              textareaRef.current.selectionStart = textareaRef.current.selectionEnd = cursor + insert.length;
            }
          }, 0);
        }
        return;
      }

      // Auto-continue numbered list
      const numMatch = currentLine.match(/^(\d+)\.\s/);
      if (numMatch) {
        e.preventDefault();
        const currentNum = parseInt(numMatch[1], 10);
        if (currentLine.trim() === `${currentNum}.`) {
          const lines = beforeCursor.split('\n');
          lines[lines.length - 1] = '';
          const newVal = lines.join('\n') + afterCursor;
          setEditingTextValue(newVal);
          setTimeout(() => {
            if (textareaRef.current) {
              textareaRef.current.selectionStart = textareaRef.current.selectionEnd = cursor - currentLine.length;
            }
          }, 0);
        } else {
          const nextNum = currentNum + 1;
          const insert = `\n${nextNum}. `;
          const newVal = beforeCursor + insert + afterCursor;
          setEditingTextValue(newVal);
          setTimeout(() => {
            if (textareaRef.current) {
              textareaRef.current.selectionStart = textareaRef.current.selectionEnd = cursor + insert.length;
            }
          }, 0);
        }
        return;
      }

      // Auto-continue checklist
      if (/^\[([ xX]?)\]\s/.test(currentLine)) {
        e.preventDefault();
        if (/^\[([ xX]?)\]\s?$/.test(currentLine.trim())) {
          const lines = beforeCursor.split('\n');
          lines[lines.length - 1] = '';
          const newVal = lines.join('\n') + afterCursor;
          setEditingTextValue(newVal);
          setTimeout(() => {
            if (textareaRef.current) {
              textareaRef.current.selectionStart = textareaRef.current.selectionEnd = cursor - currentLine.length;
            }
          }, 0);
        } else {
          const insert = '\n[ ] ';
          const newVal = beforeCursor + insert + afterCursor;
          setEditingTextValue(newVal);
          setTimeout(() => {
            if (textareaRef.current) {
              textareaRef.current.selectionStart = textareaRef.current.selectionEnd = cursor + insert.length;
            }
          }, 0);
        }
        return;
      }
    }
  };

  const handleTextEditSubmit = () => {
    if (editingTextId) {
      if (editingTextValue.trim()) {
        setElements((prev) =>
          prev.map((el) =>
            el.id === editingTextId
              ? {
                  ...el,
                  text: editingTextValue,
                  fontSize: editingFontSize,
                  fontStyle: editingFontStyle,
                  align: editingAlign,
                  fontFamily: editingFontFamily,
                }
              : el
          )
        );
        if (onCommitHistory) onCommitHistory();
      } else {
        setElements((prev) => prev.filter((el) => el.id !== editingTextId));
        setSelectedIds([]);
        if (onCommitHistory) onCommitHistory();
      }
    }
    setEditingTextId(null);
    setEditingTextPos(null);
  };

  return (
    <div className="canvas-surface touch-none w-full h-full relative bg-[var(--color-paper)] overflow-hidden select-none">
      {/* Background Dot Grid */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, oklch(76% 0.02 255) 1.4px, transparent 1.4px)',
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
            const isSelected = selectedIds.includes(el.id);

            if (el.type === 'frame') {
              // No fill, so clicks inside the frame still reach the board.
              return (
                <Group
                  key={el.id}
                  id={el.id}
                  x={el.x}
                  y={el.y}
                  rotation={el.rotation || 0}
                  scaleX={el.scaleX || 1}
                  scaleY={el.scaleY || 1}
                  draggable={activeTool === 'select' && !el.locked}
                  onClick={(e) => handleSelectElement(el.id, e.evt.shiftKey)}
                  onTap={() => handleSelectElement(el.id, false)}
                  onDragStart={(e) => handleShapeDragStart(e, el)}
                  onDragMove={(e) => handleShapeDragMove(e, el)}
                  onDragEnd={(e) => handleShapeDragEnd(e, el)}
                  onTransformEnd={(e) => handleShapeTransformEnd(e, el)}
                >
                  <Rect width={el.width} height={el.height} stroke={el.stroke} strokeWidth={el.strokeWidth} cornerRadius={8} hitStrokeWidth={16} />
                  <KonvaText y={-26} text={el.text || ''} fontSize={16} fontStyle="bold" fill="#475569" />
                </Group>
              );
            }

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
                  dash={el.dash}
                  cornerRadius={6}
                  opacity={el.opacity}
                  rotation={el.rotation || 0}
                  scaleX={el.scaleX || 1}
                  scaleY={el.scaleY || 1}
                  draggable={activeTool === 'select' && !el.locked}
                  onClick={(e) => handleSelectElement(el.id, e.evt.shiftKey)}
                  onTap={() => handleSelectElement(el.id, false)}
                  onDragStart={(e) => handleShapeDragStart(e, el)}
                  onDragMove={(e) => handleShapeDragMove(e, el)}
                  onDragEnd={(e) => handleShapeDragEnd(e, el)}
                  onTransformEnd={(e) => handleShapeTransformEnd(e, el)}
                  onMouseEnter={() => setHoveredShapeId(el.id)}
                  onMouseLeave={() => setHoveredShapeId((prev) => (prev === el.id ? null : prev))}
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
                  dash={el.dash}
                  opacity={el.opacity}
                  rotation={el.rotation || 0}
                  scaleX={el.scaleX || 1}
                  scaleY={el.scaleY || 1}
                  draggable={activeTool === 'select' && !el.locked}
                  onClick={(e) => handleSelectElement(el.id, e.evt.shiftKey)}
                  onTap={() => handleSelectElement(el.id, false)}
                  onDragStart={(e) => handleShapeDragStart(e, el)}
                  onDragMove={(e) => handleShapeDragMove(e, el)}
                  onDragEnd={(e) => handleShapeDragEnd(e, el)}
                  onTransformEnd={(e) => handleShapeTransformEnd(e, el)}
                  onMouseEnter={() => setHoveredShapeId(el.id)}
                  onMouseLeave={() => setHoveredShapeId((prev) => (prev === el.id ? null : prev))}
                />
              );
            }

            if (el.type === 'diamond' || el.type === 'hexagon' || el.type === 'parallelogram') {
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
                  dash={el.dash}
                  opacity={el.opacity}
                  rotation={el.rotation || 0}
                  scaleX={el.scaleX || 1}
                  scaleY={el.scaleY || 1}
                  draggable={activeTool === 'select' && !el.locked}
                  onClick={(e) => handleSelectElement(el.id, e.evt.shiftKey)}
                  onTap={() => handleSelectElement(el.id, false)}
                  onDragStart={(e) => handleShapeDragStart(e, el)}
                  onDragMove={(e) => handleShapeDragMove(e, el)}
                  onDragEnd={(e) => handleShapeDragEnd(e, el)}
                  onTransformEnd={(e) => handleShapeTransformEnd(e, el)}
                  onMouseEnter={() => setHoveredShapeId(el.id)}
                  onMouseLeave={() => setHoveredShapeId((prev) => (prev === el.id ? null : prev))}
                />
              );
            }

            if (el.type === 'triangle') {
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
                  dash={el.dash}
                  opacity={el.opacity}
                  rotation={el.rotation || 0}
                  scaleX={el.scaleX || 1}
                  scaleY={el.scaleY || 1}
                  draggable={activeTool === 'select' && !el.locked}
                  onClick={(e) => handleSelectElement(el.id, e.evt.shiftKey)}
                  onTap={() => handleSelectElement(el.id, false)}
                  onDragStart={(e) => handleShapeDragStart(e, el)}
                  onDragMove={(e) => handleShapeDragMove(e, el)}
                  onDragEnd={(e) => handleShapeDragEnd(e, el)}
                  onTransformEnd={(e) => handleShapeTransformEnd(e, el)}
                  onMouseEnter={() => setHoveredShapeId(el.id)}
                  onMouseLeave={() => setHoveredShapeId((prev) => (prev === el.id ? null : prev))}
                />
              );
            }

            if (el.type === 'star') {
              const radius = Math.max(Math.abs((el.width || 20) / 2), 10);
              return (
                <Star
                  key={el.id}
                  id={el.id}
                  x={el.x + (el.width || 0) / 2}
                  y={el.y + (el.height || 0) / 2}
                  numPoints={5}
                  innerRadius={radius * 0.45}
                  outerRadius={radius}
                  stroke={el.stroke}
                  fill={el.fill}
                  strokeWidth={el.strokeWidth}
                  dash={el.dash}
                  opacity={el.opacity}
                  rotation={el.rotation || 0}
                  scaleX={el.scaleX || 1}
                  scaleY={el.scaleY || 1}
                  draggable={activeTool === 'select' && !el.locked}
                  onClick={(e) => handleSelectElement(el.id, e.evt.shiftKey)}
                  onTap={() => handleSelectElement(el.id, false)}
                  onDragStart={(e) => handleShapeDragStart(e, el)}
                  onDragMove={(e) => handleShapeDragMove(e, el)}
                  onDragEnd={(e) => handleShapeDragEnd(e, el)}
                  onTransformEnd={(e) => handleShapeTransformEnd(e, el)}
                  onMouseEnter={() => setHoveredShapeId(el.id)}
                  onMouseLeave={() => setHoveredShapeId((prev) => (prev === el.id ? null : prev))}
                />
              );
            }

            if (el.type === 'arrow') {
              return (
                <Arrow
                  key={el.id}
                  id={el.id}
                  x={el.x}
                  y={el.y}
                  points={el.points || [0, 0, 0, 0]}
                  pointerLength={10}
                  pointerWidth={10}
                  stroke={el.stroke}
                  fill={el.stroke}
                  strokeWidth={el.strokeWidth}
                  dash={el.dash}
                  opacity={el.opacity}
                  rotation={el.rotation || 0}
                  scaleX={el.scaleX || 1}
                  scaleY={el.scaleY || 1}
                  draggable={activeTool === 'select' && !el.locked}
                  onClick={(e) => handleSelectElement(el.id, e.evt.shiftKey)}
                  onTap={() => handleSelectElement(el.id, false)}
                  onDragStart={(e) => handleShapeDragStart(e, el)}
                  onDragMove={(e) => handleShapeDragMove(e, el)}
                  onDragEnd={(e) => handleShapeDragEnd(e, el)}
                  onTransformEnd={(e) => handleShapeTransformEnd(e, el)}
                />
              );
            }

            if (el.type === 'line' || el.type === 'pencil' || el.type === 'highlighter') {
              return (
                <Line
                  key={el.id}
                  id={el.id}
                  x={el.x}
                  y={el.y}
                  points={el.points || [0, 0]}
                  stroke={el.stroke}
                  strokeWidth={el.strokeWidth}
                  dash={el.dash}
                  lineCap={el.type === 'highlighter' ? 'square' : 'round'}
                  lineJoin="round"
                  tension={el.type === 'pencil' || el.type === 'highlighter' ? 0.5 : 0}
                  opacity={el.opacity}
                  rotation={el.rotation || 0}
                  scaleX={el.scaleX || 1}
                  scaleY={el.scaleY || 1}
                  draggable={activeTool === 'select' && !el.locked}
                  onClick={(e) => handleSelectElement(el.id, e.evt.shiftKey)}
                  onTap={() => handleSelectElement(el.id, false)}
                  onDragStart={(e) => handleShapeDragStart(e, el)}
                  onDragMove={(e) => handleShapeDragMove(e, el)}
                  onDragEnd={(e) => handleShapeDragEnd(e, el)}
                  onTransformEnd={(e) => handleShapeTransformEnd(e, el)}
                />
              );
            }

            if (el.type === 'sticky') {
              return (
                <Group
                  key={el.id}
                  id={el.id}
                  x={el.x}
                  y={el.y}
                  rotation={el.rotation || 0}
                  scaleX={el.scaleX || 1}
                  scaleY={el.scaleY || 1}
                  draggable={activeTool === 'select' && !el.locked}
                  onClick={(e) => handleSelectElement(el.id, e.evt.shiftKey)}
                  onTap={() => handleSelectElement(el.id, false)}
                  onDblClick={() => {
                    if (el.locked) return;
                    setEditingTextId(el.id);
                    setEditingTextValue(el.text || '');
                    setEditingFontSize(el.fontSize || 15);
                    setEditingFontStyle(el.fontStyle || 'normal');
                    setEditingAlign(el.align || 'left');
                    setEditingFontFamily(el.fontFamily || 'sans-serif');
                    setEditingTextPos({
                      x: el.x * viewport.scale + viewport.x + 10,
                      y: el.y * viewport.scale + viewport.y + 10,
                    });
                  }}
                  onDragStart={(e) => handleShapeDragStart(e, el)}
                  onDragMove={(e) => handleShapeDragMove(e, el)}
                  onDragEnd={(e) => handleShapeDragEnd(e, el)}
                  onTransformEnd={(e) => handleShapeTransformEnd(e, el)}
                  onMouseEnter={() => setHoveredShapeId(el.id)}
                  onMouseLeave={() => setHoveredShapeId((prev) => (prev === el.id ? null : prev))}
                >
                  <Rect
                    width={el.width || 140}
                    height={el.height || 140}
                    fill={el.fill || '#fef08a'}
                    stroke={el.stroke || '#ca8a04'}
                    strokeWidth={1}
                    cornerRadius={6}
                    shadowColor="rgba(0,0,0,0.08)"
                    shadowBlur={8}
                    shadowOffset={{ x: 0, y: 3 }}
                    opacity={el.opacity || 0.95}
                  />
                  <KonvaText
                    text={el.text || ''}
                    width={(el.width || 140) - 20}
                    height={(el.height || 140) - 20}
                    x={10}
                    y={10}
                    fontSize={el.fontSize || 15}
                    fontFamily={el.fontFamily || 'sans-serif'}
                    fontStyle={el.fontStyle || 'normal'}
                    align={el.align || 'left'}
                    lineHeight={el.lineHeight || 1.35}
                    fill="#1e293b"
                    wrap="word"
                  />
                </Group>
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
                  fontStyle={el.fontStyle || 'normal'}
                  align={el.align || 'left'}
                  lineHeight={el.lineHeight || 1.35}
                  fill={el.fill || el.stroke}
                  opacity={el.opacity}
                  rotation={el.rotation || 0}
                  scaleX={el.scaleX || 1}
                  scaleY={el.scaleY || 1}
                  draggable={activeTool === 'select' && !el.locked}
                  onClick={(e) => handleSelectElement(el.id, e.evt.shiftKey)}
                  onTap={() => handleSelectElement(el.id, false)}
                  onDblClick={() => {
                    if (el.locked) return;
                    setEditingTextId(el.id);
                    setEditingTextValue(el.text || '');
                    setEditingFontSize(el.fontSize || 20);
                    setEditingFontStyle(el.fontStyle || 'normal');
                    setEditingAlign(el.align || 'left');
                    setEditingFontFamily(el.fontFamily || 'sans-serif');
                    setEditingTextPos({
                      x: el.x * viewport.scale + viewport.x,
                      y: el.y * viewport.scale + viewport.y,
                    });
                  }}
                  onDragStart={(e) => handleShapeDragStart(e, el)}
                  onDragMove={(e) => handleShapeDragMove(e, el)}
                  onDragEnd={(e) => handleShapeDragEnd(e, el)}
                  onTransformEnd={(e) => handleShapeTransformEnd(e, el)}
                />
              );
            }

            if (el.type === 'image') {
              return (
                <URLImage
                  key={el.id}
                  element={el}
                  isSelected={isSelected}
                  onSelect={(e: any) => handleSelectElement(el.id, e.evt?.shiftKey)}
                  onDragStart={(e: any) => handleShapeDragStart(e, el)}
                  onDragMove={(e: any) => handleShapeDragMove(e, el)}
                  onDragEnd={(e: any) => handleShapeDragEnd(e, el)}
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

          {/* Shape Connection Anchor Dots */}
          {visibleConnectorPoints.map((cp) => {
            const isHovered = hoveredConnectorId === cp.id;
            const isSnapped = snapTargetPoint?.id === cp.id;
            const isActive = isHovered || isSnapped;

            return (
              <Group key={cp.id}>
                {/* Magnetic Snap Target Ring */}
                {isSnapped && (
                  <Circle
                    x={cp.x}
                    y={cp.y}
                    radius={16 / viewport.scale}
                    stroke="#1d5fd0"
                    strokeWidth={2 / viewport.scale}
                    dash={[4 / viewport.scale, 3 / viewport.scale]}
                    opacity={0.85}
                    listening={false}
                  />
                )}
                {/* Connector Dot Handle */}
                <Circle
                  x={cp.x}
                  y={cp.y}
                  radius={(isActive ? 7 : 5) / viewport.scale}
                  fill={isActive ? '#1d5fd0' : '#3b7ae0'}
                  stroke="#ffffff"
                  strokeWidth={2 / viewport.scale}
                  shadowColor="rgba(0,0,0,0.35)"
                  shadowBlur={4 / viewport.scale}
                  shadowOffset={{ x: 0, y: 1 / viewport.scale }}
                  onMouseEnter={(e) => {
                    setHoveredConnectorId(cp.id);
                    const container = e.target.getStage()?.container();
                    if (container) container.style.cursor = 'crosshair';
                  }}
                  onMouseLeave={(e) => {
                    setHoveredConnectorId(null);
                    const container = e.target.getStage()?.container();
                    if (container) container.style.cursor = 'default';
                  }}
                  onMouseDown={(e) => {
                    e.cancelBubble = true;
                    handleConnectorMouseDown(cp);
                  }}
                  onTouchStart={(e) => {
                    e.cancelBubble = true;
                    handleConnectorMouseDown(cp);
                  }}
                />
              </Group>
            );
          })}

          {/* Marquee Selection Drag Box */}
          {selectionBox && (
            <Rect
              x={Math.min(selectionBox.startX, selectionBox.currentX)}
              y={Math.min(selectionBox.startY, selectionBox.currentY)}
              width={Math.abs(selectionBox.currentX - selectionBox.startX)}
              height={Math.abs(selectionBox.currentY - selectionBox.startY)}
              fill="rgba(29, 95, 208, 0.08)"
              stroke="#1d5fd0"
              strokeWidth={1 / viewport.scale}
              dash={[4 / viewport.scale, 4 / viewport.scale]}
              listening={false}
            />
          )}

          {/* Transformer for Selection tool */}
          <Transformer
            ref={transformerRef}
            borderStroke="#1d5fd0"
            borderStrokeWidth={1.5}
            borderDash={[4, 4]}
            anchorStroke="#1d5fd0"
            anchorFill="#ffffff"
            anchorSize={8}
            anchorCornerRadius={2}
            boundBoxFunc={(oldBox, newBox) => {
              if (Math.abs(newBox.width) < 10 || Math.abs(newBox.height) < 10) {
                return oldBox;
              }
              return newBox;
            }}
            onTransform={() => {
              setTransformTick((t) => t + 1);
            }}
            onTransformEnd={() => {
              const nodes = transformerRef.current?.nodes() || [];
              if (nodes.length === 0) return;
              setElements((prev) =>
                prev.map((item) => {
                  const node = nodes.find((n: any) => n.id() === item.id);
                  if (!node) return item;
                  const origin = getShapeOrigin(node, item);
                  return {
                    ...item,
                    x: origin.x,
                    y: origin.y,
                    rotation: node.rotation(),
                    scaleX: node.scaleX(),
                    scaleY: node.scaleY(),
                  };
                })
              );
              if (onCommitHistory) onCommitHistory();
            }}
          />
        </Layer>
        <Layer listening={false}>
          {laser.length > 0 && (
            <Line points={laser} stroke="#e11d48" strokeWidth={4 / viewport.scale} lineCap="round" lineJoin="round" tension={0.4} shadowColor="#e11d48" shadowBlur={12} />
          )}
        </Layer>
      </Stage>

      {/* Inline Text Editor Overlay with Floating Rich Options */}
      {editingTextId && editingTextPos && (
        <div
          className="absolute z-50 flex flex-col gap-2 pointer-events-auto"
          style={{
            left: `${Math.max(16, editingTextPos.x)}px`,
            top: `${editingTextPos.y > 90 ? editingTextPos.y - 54 : editingTextPos.y + 70}px`,
          }}
        >
          {/* Floating Rich Formatting Toolbar */}
          <TextFormattingBar
            fontSize={editingFontSize}
            setFontSize={(size) => {
              setEditingFontSize(size);
              if (editingTextId) {
                setElements((prev) =>
                  prev.map((el) => (el.id === editingTextId ? { ...el, fontSize: size } : el))
                );
              }
            }}
            fontStyle={editingFontStyle}
            setFontStyle={handleSetFontStyle}
            align={editingAlign}
            setAlign={handleSetAlign}
            fontFamily={editingFontFamily}
            setFontFamily={handleSetFontFamily}
            onApplyList={handleApplyList}
            onApplyHeading={handleApplyHeading}
            onClose={handleTextEditSubmit}
          />

          {/* Inline Textarea Input */}
          <textarea
            ref={textareaRef}
            value={editingTextValue}
            onChange={handleTextareaChange}
            onBlur={handleTextEditSubmit}
            onKeyDown={handleTextareaKeyDown}
            autoFocus
            className="p-2.5 bg-[var(--color-card)] border-2 border-[var(--color-accent)] rounded-xl outline-none ring-4 ring-[var(--color-focus)]/20 resize shadow-popover text-[var(--color-ink)]"
            style={{
              fontSize: `${Math.max(13, editingFontSize * viewport.scale)}px`,
              fontFamily: editingFontFamily,
              fontWeight: editingFontStyle.includes('bold') ? 700 : 400,
              fontStyle: editingFontStyle.includes('italic') ? 'italic' : 'normal',
              textAlign: editingAlign,
              lineHeight: 1.35,
              minWidth: '240px',
              minHeight: '70px',
            }}
          />
        </div>
      )}
    </div>
  );
};
