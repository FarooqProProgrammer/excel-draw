/* Hallmark · component: toolbar · genre: modern-minimal · theme: Coral-Soft
 * states: default · hover · focus · active · disabled
 * contrast: pass (48)
 */
import React, { useEffect, useRef } from 'react';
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
  Eraser,
  Hexagon,
  RectangleHorizontal,
  Zap,
  Frame,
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
        { id: 'frame', icon: <Frame className="w-4 h-4" strokeWidth={1.8} />, label: 'Frame', shortcut: 'F' },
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
        { id: 'hexagon', icon: <Hexagon className="w-4 h-4" strokeWidth={1.8} />, label: 'Hexagon', shortcut: 'X' },
        { id: 'parallelogram', icon: <RectangleHorizontal className="w-4 h-4 -skew-x-12" strokeWidth={1.8} />, label: 'Parallelogram', shortcut: 'G' },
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
        { id: 'laser', icon: <Zap className="w-4 h-4" strokeWidth={1.8} />, label: 'Laser pointer', shortcut: 'K' },
        { id: 'eraser', icon: <Eraser className="w-4 h-4" strokeWidth={1.8} />, label: 'Eraser', shortcut: 'E' },
      ],
    },
  ];

  useEffect(() => {
    const open = (e: KeyboardEvent) => {
      const busy = (e.target as HTMLElement).closest('input, textarea, [role=dialog]');
      if (!busy && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'i') fileInputRef.current?.click();
    };
    window.addEventListener('keydown', open);
    return () => window.removeEventListener('keydown', open);
  }, []);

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
    <div className="fixed z-40 pointer-events-none max-md:inset-x-2 max-md:bottom-2 md:left-3 md:top-14 md:bottom-0 flex md:items-center justify-center">
      <nav
        aria-label="Drawing tools"
        className="dock pointer-events-auto flex md:flex-col gap-0.5 p-1 rounded-xl max-w-full overflow-x-auto md:max-h-[calc(100%-1.5rem)] md:overflow-x-hidden md:overflow-y-auto"
      >
        <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" aria-hidden="true" />
        {toolGroups.map((group, groupIdx) => (
          <React.Fragment key={group.group}>
            {groupIdx > 0 && <div className="shrink-0 bg-[var(--color-rule)] max-md:w-px max-md:h-6 max-md:my-auto max-md:mx-0.5 md:h-px md:my-0.5" aria-hidden="true" />}
            {group.items.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => handleToolClick(tool.id)}
                aria-pressed={activeTool === tool.id}
                aria-label={`${tool.label} (${tool.shortcut})`}
                title={`${tool.label} (${tool.shortcut})`}
                className="icon-btn max-md:!w-10 max-md:!h-10 md:!h-8"
              >
                {tool.icon}
              </button>
            ))}
          </React.Fragment>
        ))}
      </nav>
    </div>
  );
};
