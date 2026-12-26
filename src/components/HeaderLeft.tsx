/* Hallmark · component: header-left · genre: modern-minimal · theme: Coral-Soft
 * states: default · hover · focus · active · disabled
 * contrast: pass (48)
 */
import React, { useState } from 'react';
import { ArrowLeft, Undo2, Redo2, Edit2, Check } from 'lucide-react';
import { Link } from 'react-router';

interface HeaderLeftProps {
  title: string;
  onTitleChange: (newTitle: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export const HeaderLeft: React.FC<HeaderLeftProps> = ({
  title,
  onTitleChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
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
    <div className="flex items-center gap-2 select-none">
      {/* Brand & New Canvas Action */}
      <div className="flex items-center gap-1.5 p-1 rounded-2xl hallmark-dock">
        <Link to="/dashboard" className="p-2 rounded-xl hallmark-btn-subtle" aria-label="Back to your drawings" title="Your drawings">
          <ArrowLeft className="w-3.5 h-3.5" />
        </Link>

        <div className="h-4 w-px bg-[var(--color-rule)] my-auto mx-0.5" aria-hidden="true" />

        {/* Editable Title */}
        {isEditing ? (
          <div className="flex items-center gap-1 px-1">
            <input
              type="text"
              value={tempTitle}
              onChange={(e) => setTempTitle(e.target.value)}
              onBlur={handleSubmit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSubmit();
                if (e.key === 'Escape') {
                  setTempTitle(title);
                  setIsEditing(false);
                }
              }}
              autoFocus
              className="px-2 py-0.5 text-xs font-medium text-[var(--color-ink)] bg-[var(--color-paper-2)] rounded-lg outline-none ring-1 ring-[var(--color-focus)] max-w-[150px]"
            />
            <button
              onClick={handleSubmit}
              className="p-1 text-[var(--color-accent)] hover:bg-[var(--color-paper-2)] rounded-md"
              title="Save Title"
            >
              <Check className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => {
              setTempTitle(title);
              setIsEditing(true);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-paper-2)] rounded-xl transition max-w-[180px] max-sm:max-w-[80px] group"
            title="Click to rename sketch"
          >
            <span className="truncate">{title || 'Untitled Sketch'}</span>
            <Edit2 className="w-3 h-3 text-[var(--color-muted)] group-hover:text-[var(--color-neutral)] transition shrink-0" />
          </button>
        )}
      </div>

      {/* History Undo / Redo */}
      <div className="flex items-center gap-0.5 p-1 rounded-2xl hallmark-dock">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="p-2 rounded-xl hallmark-btn-subtle disabled:opacity-25 disabled:pointer-events-none"
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          <Undo2 className="w-3.5 h-3.5" strokeWidth={1.8} />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className="p-2 rounded-xl hallmark-btn-subtle disabled:opacity-25 disabled:pointer-events-none"
          title="Redo (Ctrl+Y)"
          aria-label="Redo"
        >
          <Redo2 className="w-3.5 h-3.5" strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
};
