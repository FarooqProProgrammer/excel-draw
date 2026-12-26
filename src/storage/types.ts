import type { CanvasElement } from '../types/canvas';

export interface Drawing {
  id: string;
  title: string;
  elements: CanvasElement[];
  thumbnail: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface DrawingStore {
  list(): Promise<Drawing[]>;
  get(id: string): Promise<Drawing | null>;
  save(drawing: Drawing): Promise<void>;
  remove(id: string): Promise<void>;
}
