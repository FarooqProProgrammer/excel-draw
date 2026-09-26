import React, { useRef } from 'react';
import { 
  MousePointer, 
  Hand, 
  Square, 
  Circle, 
  Diamond, 
  ArrowUpRight, 
  Minus, 
  Pencil, 
  Type, 
  Image as ImageIcon, 
  Eraser
} from 'lucide-react';
import type { ToolType } from '../types/canvas';

interface ToolbarProps {
  activeTool: ToolType;
  setActiveTool: (tool: ToolType) => void;
  onImageUpload: (file: File) => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  activeTool,
  setActiveTool,
  onImageUpload,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tools: { id: ToolType; icon: React.ReactNode; label: string; shortcut: string }[] = [
    { id: 'select', icon: <MousePointer className="w-4 h-4" />, label: 'Selection', shortcut: '1' },
    { id: 'pan', icon: <Hand className="w-4 h-4" />, label: 'Hand (Pan)', shortcut: '2' },
    { id: 'rect', icon: <Square className="w-4 h-4" />, label: 'Rectangle', shortcut: '3' },
    { id: 'diamond', icon: <Diamond className="w-4 h-4" />, label: 'Diamond', shortcut: '4' },
    { id: 'circle', icon: <Circle className="w-4 h-4" />, label: 'Circle', shortcut: '5' },
    { id: 'arrow', icon: <ArrowUpRight className="w-4 h-4" />, label: 'Arrow', shortcut: '6' },
    { id: 'line', icon: <Minus className="w-4 h-4" />, label: 'Line', shortcut: '7' },
    { id: 'pencil', icon: <Pencil className="w-4 h-4" />, label: 'Draw', shortcut: '8' },
    { id: 'text', icon: <Type className="w-4 h-4" />, label: 'Text', shortcut: '9' },
    { id: 'image', icon: <ImageIcon className="w-4 h-4" />, label: 'Insert Image', shortcut: '0' },
    { id: 'eraser', icon: <Eraser className="w-4 h-4" />, label: 'Eraser', shortcut: 'E' },
  ];

  const handleToolClick = (toolId: ToolType) => {
    if (toolId === 'image') {
      fileInputRef.current?.click();
    } else {
      setActiveTool(toolId);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImageUpload(file);
    }
    e.target.value = '';
  };

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 p-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-800 transition-all hover:shadow-purple-500/10">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />

      {tools.map((tool) => {
        const isActive = activeTool === tool.id;
        return (
          <button
            key={tool.id}
            onClick={() => handleToolClick(tool.id)}
            className={`relative p-2.5 rounded-xl flex items-center justify-center transition-all ${
              isActive
                ? 'bg-purple-600 text-white shadow-md scale-105'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
            }`}
            title={`${tool.label} (${tool.shortcut})`}
          >
            {tool.icon}
            <span className="absolute -bottom-0.5 right-1 text-[8px] font-mono opacity-50">
              {tool.shortcut}
            </span>
          </button>
        );
      })}
    </div>
  );
};
