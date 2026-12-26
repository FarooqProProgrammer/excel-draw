export type ToolType = 
  | 'select' 
  | 'pan' 
  | 'rect' 
  | 'circle' 
  | 'diamond' 
  | 'triangle'
  | 'star'
  | 'hexagon'
  | 'parallelogram'
  | 'laser'
  | 'frame'
  | 'arrow' 
  | 'line' 
  | 'pencil' 
  | 'highlighter'
  | 'sticky'
  | 'text' 
  | 'image' 
  | 'eraser';

export interface CanvasElement {
  id: string;
  groupId?: string;
  type: 
    | 'rect' 
    | 'circle' 
    | 'diamond' 
    | 'triangle' 
    | 'star' 
    | 'hexagon'
    | 'parallelogram'
    | 'frame'
    | 'arrow' 
    | 'line' 
    | 'pencil' 
    | 'highlighter' 
    | 'sticky' 
    | 'text' 
    | 'image';
  x: number;
  y: number;
  width?: number;
  height?: number;
  points?: number[];
  stroke: string;
  fill: string;
  strokeWidth: number;
  opacity: number;
  dash?: number[];
  locked?: boolean;
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  fontStyle?: string;
  align?: 'left' | 'center' | 'right';
  lineHeight?: number;
  src?: string;
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
}

export interface CanvasViewport {
  x: number;
  y: number;
  scale: number;
}
