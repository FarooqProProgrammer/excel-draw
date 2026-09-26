/* Hallmark · component: text-formatting-bar · genre: modern-minimal · theme: Coral-Soft
 * states: default · hover · focus · active · disabled
 * contrast: pass (48)
 */
import React from 'react';
import {
  Heading1,
  Heading2,
  Heading3,
  Heading,
  List,
  ListOrdered,
  CheckSquare,
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Check,
} from 'lucide-react';

export interface TextFormattingProps {
  fontSize: number;
  setFontSize: (size: number) => void;
  fontStyle: string;
  setFontStyle: (style: string) => void;
  align: 'left' | 'center' | 'right';
  setAlign: (align: 'left' | 'center' | 'right') => void;
  fontFamily: string;
  setFontFamily: (font: string) => void;
  onApplyList: (type: 'bullet' | 'number' | 'check') => void;
  onApplyHeading: (level: 1 | 2 | 3 | 0) => void;
  onClose?: () => void;
}

const FONT_FAMILIES = [
  { id: 'sans-serif', label: 'Sans' },
  { id: "'Caveat', cursive, sans-serif", label: 'Hand' },
  { id: 'monospace', label: 'Mono' },
  { id: 'serif', label: 'Serif' },
];

export const TextFormattingBar: React.FC<TextFormattingProps> = ({
  fontSize,
  fontStyle,
  setFontStyle,
  align,
  setAlign,
  fontFamily,
  setFontFamily,
  onApplyList,
  onApplyHeading,
  onClose,
}) => {
  const isBold = fontStyle.includes('bold');
  const isItalic = fontStyle.includes('italic');

  const toggleBold = () => {
    if (isBold) {
      setFontStyle(isItalic ? 'italic' : 'normal');
    } else {
      setFontStyle(isItalic ? 'bold italic' : 'bold');
    }
  };

  const toggleItalic = () => {
    if (isItalic) {
      setFontStyle(isBold ? 'bold' : 'normal');
    } else {
      setFontStyle(isBold ? 'bold italic' : 'italic');
    }
  };

  return (
    <div 
      className="hallmark-dock flex items-center gap-1.5 p-1.5 rounded-xl text-xs shadow-dock select-none animate-in fade-in slide-in-from-bottom-2 duration-150 border border-[var(--color-rule)] bg-[var(--color-card)] backdrop-blur-md"
      onMouseDown={(e) => e.stopPropagation()} // Prevent losing focus in textarea
    >
      {/* Heading Styles */}
      <div className="flex items-center gap-0.5 border-r border-[var(--color-rule)] pr-1.5">
        <button
          type="button"
          onClick={() => onApplyHeading(1)}
          className={`p-1.5 rounded-lg transition ${
            fontSize >= 28
              ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)] font-bold'
              : 'text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
          }`}
          title="Heading 1 (Large - #)"
        >
          <Heading1 className="w-4 h-4" strokeWidth={2.2} />
        </button>

        <button
          type="button"
          onClick={() => onApplyHeading(2)}
          className={`p-1.5 rounded-lg transition ${
            fontSize >= 22 && fontSize < 28
              ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)] font-bold'
              : 'text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
          }`}
          title="Heading 2 (Medium - ##)"
        >
          <Heading2 className="w-4 h-4" strokeWidth={2.2} />
        </button>

        <button
          type="button"
          onClick={() => onApplyHeading(3)}
          className={`p-1.5 rounded-lg transition ${
            fontSize >= 18 && fontSize < 22
              ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)] font-bold'
              : 'text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
          }`}
          title="Heading 3 (Small - ###)"
        >
          <Heading3 className="w-4 h-4" strokeWidth={2.2} />
        </button>

        <button
          type="button"
          onClick={() => onApplyHeading(0)}
          className={`p-1.5 rounded-lg transition ${
            fontSize < 18
              ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)] font-bold'
              : 'text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
          }`}
          title="Normal Body Text"
        >
          <Heading className="w-4 h-4" strokeWidth={1.8} />
        </button>
      </div>

      {/* Lists */}
      <div className="flex items-center gap-0.5 border-r border-[var(--color-rule)] pr-1.5">
        <button
          type="button"
          onClick={() => onApplyList('bullet')}
          className="p-1.5 rounded-lg text-[var(--color-ink)] hover:bg-[var(--color-paper-2)] transition"
          title="Bulleted List (- or *)"
        >
          <List className="w-4 h-4" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={() => onApplyList('number')}
          className="p-1.5 rounded-lg text-[var(--color-ink)] hover:bg-[var(--color-paper-2)] transition"
          title="Numbered List (1.)"
        >
          <ListOrdered className="w-4 h-4" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={() => onApplyList('check')}
          className="p-1.5 rounded-lg text-[var(--color-ink)] hover:bg-[var(--color-paper-2)] transition"
          title="Checklist ([ ])"
        >
          <CheckSquare className="w-4 h-4" strokeWidth={2} />
        </button>
      </div>

      {/* Bold & Italic */}
      <div className="flex items-center gap-0.5 border-r border-[var(--color-rule)] pr-1.5">
        <button
          type="button"
          onClick={toggleBold}
          className={`p-1.5 rounded-lg transition ${
            isBold
              ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)] font-bold'
              : 'text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
          }`}
          title="Bold (Ctrl+B)"
        >
          <Bold className="w-4 h-4" strokeWidth={2.4} />
        </button>

        <button
          type="button"
          onClick={toggleItalic}
          className={`p-1.5 rounded-lg transition ${
            isItalic
              ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)] font-bold'
              : 'text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
          }`}
          title="Italic (Ctrl+I)"
        >
          <Italic className="w-4 h-4" strokeWidth={2.4} />
        </button>
      </div>

      {/* Alignment */}
      <div className="flex items-center gap-0.5 border-r border-[var(--color-rule)] pr-1.5">
        <button
          type="button"
          onClick={() => setAlign('left')}
          className={`p-1.5 rounded-lg transition ${
            align === 'left'
              ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)]'
              : 'text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
          }`}
          title="Align Left"
        >
          <AlignLeft className="w-4 h-4" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={() => setAlign('center')}
          className={`p-1.5 rounded-lg transition ${
            align === 'center'
              ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)]'
              : 'text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
          }`}
          title="Align Center"
        >
          <AlignCenter className="w-4 h-4" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={() => setAlign('right')}
          className={`p-1.5 rounded-lg transition ${
            align === 'right'
              ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)]'
              : 'text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
          }`}
          title="Align Right"
        >
          <AlignRight className="w-4 h-4" strokeWidth={2} />
        </button>
      </div>

      {/* Font Family Selector */}
      <div className="flex items-center gap-1">
        {FONT_FAMILIES.map((font) => (
          <button
            key={font.id}
            type="button"
            onClick={() => setFontFamily(font.id)}
            className={`px-1.5 py-1 text-[11px] rounded-md transition font-medium ${
              fontFamily === font.id
                ? 'bg-[var(--color-accent)] text-white shadow-xs'
                : 'text-[var(--color-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
            }`}
            title={`Font: ${font.label}`}
          >
            {font.label}
          </button>
        ))}
      </div>

      {/* Done / Confirm Button */}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="ml-1 p-1.5 rounded-lg bg-[var(--color-accent)] text-white hover:opacity-90 transition shadow-xs"
          title="Done (Escape or Ctrl+Enter)"
        >
          <Check className="w-4 h-4" strokeWidth={2.4} />
        </button>
      )}
    </div>
  );
};
