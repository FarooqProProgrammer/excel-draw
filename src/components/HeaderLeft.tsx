import React, { useState } from 'react';
import { Sparkles, Undo2, Redo2, FileEdit } from 'lucide-react';

interface HeaderLeftProps {
  title: string;
  onTitleChange: (newTitle: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onNewDrawing: () => void;
}

export const HeaderLeft: React.FC<HeaderLeftProps> = ({
  title,
  onTitleChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onNewDrawing,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [tempTitle, setTempTitle] = useState(title);

  const handleSubmit = () => {
    setIsEditing(false);
    if (tempTitle.trim()) {
      onTitleChange(tempTitle.trim());
    } else {
      setTempTitle(title);
    }
  };

  return (
    <div className="fixed top-4 left-4 z-40 flex items-center gap-2">
      {/* Brand & New Drawing */}
      <button
        onClick={onNewDrawing}
        className="flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs rounded-2xl shadow-lg transition-all hover:scale-105 active:scale-95"
        title="Start New Drawing"
      >
        <Sparkles className="w-4 h-4" />
        <span className="hidden sm:inline">ExcelDraw</span>
      </button>

      {/* Editable Title */}
      <div className="flex items-center bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-md border border-slate-200/80 dark:border-slate-800 p-1">
        {isEditing ? (
          <input
            type="text"
            value={tempTitle}
            onChange={(e) => setTempTitle(e.target.value)}
            onBlur={handleSubmit}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            autoFocus
            className="px-2 py-1 text-xs font-bold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 rounded-xl outline-none border border-purple-500 max-w-[140px]"
          />
        ) : (
          <button
            onClick={() => {
              setTempTitle(title);
              setIsEditing(true);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition max-w-[160px]"
            title="Click to rename"
          >
            <span className="truncate">{title || 'Untitled Sketch'}</span>
            <FileEdit className="w-3 h-3 text-slate-400 shrink-0" />
          </button>
        )}
      </div>

      {/* Undo & Redo */}
      <div className="flex items-center bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-md border border-slate-200/80 dark:border-slate-800 p-1">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-30 disabled:hover:bg-transparent transition"
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-30 disabled:hover:bg-transparent transition"
          title="Redo (Ctrl+Y)"
        >
          <Redo2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
