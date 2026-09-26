export type ToolType = 
  | 'select' 
  | 'pan' 
  | 'rect' 
  | 'circle' 
  | 'diamond' 
  | 'arrow' 
  | 'line' 
  | 'pencil' 
  | 'text' 
  | 'image' 
  | 'eraser';

export interface CanvasElement {
  id: string;
  type: 'rect' | 'circle' | 'diamond' | 'arrow' | 'line' | 'pencil' | 'text' | 'image';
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
  text?: string;
  fontSize?: number;
  fontFamily?: string;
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
