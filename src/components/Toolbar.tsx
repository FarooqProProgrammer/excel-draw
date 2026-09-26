/* Hallmark · component: toolbar · genre: modern-minimal · theme: Coral-Soft
 * states: default · hover · focus · active · disabled
 * contrast: pass (48)
 */
import React, { useRef } from 'react';
import { 
  MousePointer, 
  Hand, 
  Square, 
  Circle, 
  Diamond, 
  Triangle,
  Star,
  ArrowUpRight, 
  Minus, 
  Pencil, 
  Highlighter,
  StickyNote,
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

  const toolGroups: {
    group: string;
    items: { id: ToolType; icon: React.ReactNode; label: string; shortcut: string }[];
  }[] = [
    {
      group: 'navigate',
      items: [
        { id: 'select', icon: <MousePointer className="w-4 h-4" strokeWidth={1.8} />, label: 'Select & Move', shortcut: 'V' },
        { id: 'pan', icon: <Hand className="w-4 h-4" strokeWidth={1.8} />, label: 'Pan Canvas', shortcut: 'H' },
      ],
    },
    {
      group: 'shapes',
      items: [
        { id: 'rect', icon: <Square className="w-4 h-4" strokeWidth={1.8} />, label: 'Rectangle', shortcut: 'R' },
        { id: 'diamond', icon: <Diamond className="w-4 h-4" strokeWidth={1.8} />, label: 'Diamond', shortcut: 'D' },
        { id: 'circle', icon: <Circle className="w-4 h-4" strokeWidth={1.8} />, label: 'Circle', shortcut: 'C' },
        { id: 'triangle', icon: <Triangle className="w-4 h-4" strokeWidth={1.8} />, label: 'Triangle', shortcut: 'Y' },
        { id: 'star', icon: <Star className="w-4 h-4" strokeWidth={1.8} />, label: 'Star', shortcut: 'S' },
        { id: 'arrow', icon: <ArrowUpRight className="w-4 h-4" strokeWidth={1.8} />, label: 'Arrow', shortcut: 'A' },
        { id: 'line', icon: <Minus className="w-4 h-4" strokeWidth={1.8} />, label: 'Line', shortcut: 'L' },
      ],
    },
    {
      group: 'draw',
      items: [
        { id: 'pencil', icon: <Pencil className="w-4 h-4" strokeWidth={1.8} />, label: 'Pencil', shortcut: 'P' },
        { id: 'highlighter', icon: <Highlighter className="w-4 h-4" strokeWidth={1.8} />, label: 'Highlighter', shortcut: 'B' },
        { id: 'sticky', icon: <StickyNote className="w-4 h-4" strokeWidth={1.8} />, label: 'Sticky Note', shortcut: 'N' },
        { id: 'text', icon: <Type className="w-4 h-4" strokeWidth={1.8} />, label: 'Text', shortcut: 'T' },
        { id: 'image', icon: <ImageIcon className="w-4 h-4" strokeWidth={1.8} />, label: 'Add Image', shortcut: 'I' },
        { id: 'eraser', icon: <Eraser className="w-4 h-4" strokeWidth={1.8} />, label: 'Eraser', shortcut: 'E' },
      ],
    },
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
    <nav 
      aria-label="Drawing Tools"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 p-1.5 rounded-2xl hallmark-dock transition-all max-w-[95vw] overflow-x-auto shadow-dock"
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
        aria-hidden="true"
      />

      {toolGroups.map((group, groupIdx) => (
        <React.Fragment key={group.group}>
          {groupIdx > 0 && (
            <div className="h-5 w-px bg-[var(--color-rule)] my-auto mx-0.5 shrink-0" aria-hidden="true" />
          )}
          <div className="flex items-center gap-1 shrink-0">
            {group.items.map((tool) => {
              const isActive = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  onClick={() => handleToolClick(tool.id)}
                  aria-pressed={isActive}
                  aria-label={`${tool.label} (Press ${tool.shortcut})`}
                  className={`group relative p-2.5 rounded-xl flex items-center justify-center transition-all ${
                    isActive
                      ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)] font-semibold shadow-xs ring-1 ring-[var(--color-accent)]'
                      : 'hallmark-btn-subtle'
                  }`}
                  title={`${tool.label} (${tool.shortcut})`}
                >
                  {tool.icon}
                  <span className="absolute -bottom-0.5 right-1 text-[8px] font-mono opacity-40 group-hover:opacity-75">
                    {tool.shortcut}
                  </span>
                </button>
              );
            })}
          </div>
        </React.Fragment>
      ))}
    </nav>
  );
};
