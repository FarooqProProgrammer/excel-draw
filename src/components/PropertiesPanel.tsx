/* Hallmark · component: properties-panel · genre: modern-minimal · theme: Coral-Soft
 * states: default · hover · focus · active · disabled
 * contrast: pass (48)
 */
import React from 'react';
import { 
  Trash2, 
  Copy, 
  Group as GroupIcon, 
  Ungroup as UngroupIcon, 
  Layers,
  List,
  ListOrdered,
  CheckSquare,
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
} from 'lucide-react';
import type { CanvasElement } from '../types/canvas';

interface PropertiesPanelProps {
  selectedElements: CanvasElement[];
  strokeColor: string;
  setStrokeColor: (color: string) => void;
  fillColor: string;
  setFillColor: (color: string) => void;
  strokeWidth: number;
  setStrokeWidth: (width: number) => void;
  opacity: number;
  setOpacity: (opacity: number) => void;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  onUpdateElementProperties?: (patch: Partial<CanvasElement>) => void;
  canGroup: boolean;
  canUngroup: boolean;
}

const STROKE_PALETTE = [
  { name: 'Charcoal', hex: '#1c1917' },
  { name: 'Slate', hex: '#475569' },
  { name: 'Terracotta', hex: '#c2410c' },
  { name: 'Amber', hex: '#b45309' },
  { name: 'Forest', hex: '#15803d' },
  { name: 'Ocean', hex: '#0369a1' },
  { name: 'Crimson', hex: '#be123c' },
];

const FILL_PALETTE = [
  { name: 'None', hex: 'transparent' },
  { name: 'Paper White', hex: '#fcfbf9' },
  { name: 'Warm Cream', hex: '#fef3c7' },
  { name: 'Soft Sage', hex: '#ecfdf5' },
  { name: 'Soft Mist', hex: '#f1f5f9' },
  { name: 'Soft Peach', hex: '#ffedd5' },
  { name: 'Soft Rose', hex: '#ffe4e6' },
];

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  selectedElements = [],
  strokeColor,
  setStrokeColor,
  fillColor,
  setFillColor,
  strokeWidth,
  setStrokeWidth,
  onDeleteSelected,
  onDuplicateSelected,
  onGroupSelected,
  onUngroupSelected,
  onUpdateElementProperties,
  canGroup,
  canUngroup,
}) => {
  const count = selectedElements.length;
  const isAllSameGroup =
    count > 1 &&
    selectedElements[0].groupId &&
    selectedElements.every((el) => el.groupId === selectedElements[0].groupId);

  const textElement = selectedElements.find((el) => el.type === 'text' || el.type === 'sticky');

  const handleApplyHeading = (level: 1 | 2 | 3 | 0) => {
    if (!onUpdateElementProperties) return;
    if (level === 1) {
      onUpdateElementProperties({ fontSize: 32, fontStyle: 'bold' });
    } else if (level === 2) {
      onUpdateElementProperties({ fontSize: 24, fontStyle: 'bold' });
    } else if (level === 3) {
      onUpdateElementProperties({ fontSize: 20, fontStyle: 'bold' });
    } else {
      onUpdateElementProperties({ fontSize: 16, fontStyle: 'normal' });
    }
  };

  const handleApplyList = (type: 'bullet' | 'number' | 'check') => {
    if (!onUpdateElementProperties || !textElement) return;
    const lines = (textElement.text || '').split('\n');
    let newLines: string[] = [];

    if (type === 'bullet') {
      const allBullets = lines.every((l) => l.startsWith('• '));
      newLines = allBullets
        ? lines.map((l) => l.replace(/^•\s*/, ''))
        : lines.map((l) => `• ${l.replace(/^(\d+\.|\•|\[[ xX]?\])\s*/, '')}`);
    } else if (type === 'number') {
      const allNumbers = lines.every((l, i) => l.startsWith(`${i + 1}. `));
      newLines = allNumbers
        ? lines.map((l) => l.replace(/^\d+\.\s*/, ''))
        : lines.map((l, i) => `${i + 1}. ${l.replace(/^(\d+\.|\•|\[[ xX]?\])\s*/, '')}`);
    } else {
      const allCheck = lines.every((l) => /^\[([ xX]?)\]\s/.test(l));
      newLines = allCheck
        ? lines.map((l) => l.replace(/^\[([ xX]?)\]\s*/, ''))
        : lines.map((l) => `[ ] ${l.replace(/^(\d+\.|\•|\[[ xX]?\])\s*/, '')}`);
    }

    onUpdateElementProperties({ text: newLines.join('\n') });
  };

  const toggleBold = () => {
    if (!onUpdateElementProperties || !textElement) return;
    const isBold = (textElement.fontStyle || '').includes('bold');
    const isItalic = (textElement.fontStyle || '').includes('italic');
    if (isBold) {
      onUpdateElementProperties({ fontStyle: isItalic ? 'italic' : 'normal' });
    } else {
      onUpdateElementProperties({ fontStyle: isItalic ? 'bold italic' : 'bold' });
    }
  };

  const toggleItalic = () => {
    if (!onUpdateElementProperties || !textElement) return;
    const isBold = (textElement.fontStyle || '').includes('bold');
    const isItalic = (textElement.fontStyle || '').includes('italic');
    if (isItalic) {
      onUpdateElementProperties({ fontStyle: isBold ? 'bold' : 'normal' });
    } else {
      onUpdateElementProperties({ fontStyle: isBold ? 'bold italic' : 'italic' });
    }
  };

  const textLines = (textElement?.text || '').split('\n');
  const isBulletActive = textLines.length > 0 && textLines.every((l) => l.startsWith('• '));
  const isNumberActive = textLines.length > 0 && textLines.every((l, i) => l.startsWith(`${i + 1}. `));
  const isCheckActive = textLines.length > 0 && textLines.every((l) => /^\[([ xX]?)\]\s/.test(l));

  return (
    <aside 
      aria-label="Shape Inspector" 
      className="p-4 rounded-2xl hallmark-dock flex flex-col gap-3.5 text-xs w-72 select-none shadow-dock animate-in fade-in slide-in-from-left-2 duration-150"
    >
      {/* Selection Header */}
      {count > 0 && (
        <div className="flex items-center justify-between pb-2 border-b border-[var(--color-rule)]">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--color-ink)]">
            <Layers className="w-3.5 h-3.5 text-[var(--color-accent)]" />
            <span>
              {isAllSameGroup
                ? `Group (${count} layers)`
                : count > 1
                ? `${count} layers selected`
                : selectedElements[0].type === 'text'
                ? 'Text Element'
                : selectedElements[0].type === 'sticky'
                ? 'Sticky Note'
                : selectedElements[0].groupId
                ? 'Group layer'
                : 'Selected layer'}
            </span>
          </div>
          {selectedElements[0]?.groupId && (
            <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-medium bg-[var(--color-accent-subtle)] text-[var(--color-accent)]">
              Grouped
            </span>
          )}
        </div>
      )}

      {/* Typography Options (Shown when text or sticky note is selected) */}
      {textElement && (
        <div className="flex flex-col gap-2.5 pb-2.5 border-b border-[var(--color-rule)]">
          <label className="text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-wider block">
            Typography & Style
          </label>

          {/* Heading Style Presets */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--color-paper-2)] border border-[var(--color-rule)]">
            <button
              onClick={() => handleApplyHeading(1)}
              className={`py-1 rounded text-center font-bold text-[11px] transition ${
                (textElement.fontSize || 20) >= 28
                  ? 'bg-[var(--color-card)] text-[var(--color-accent)] shadow-xs'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              }`}
              title="Heading 1 (32px)"
            >
              H1
            </button>
            <button
              onClick={() => handleApplyHeading(2)}
              className={`py-1 rounded text-center font-bold text-[11px] transition ${
                (textElement.fontSize || 20) >= 22 && (textElement.fontSize || 20) < 28
                  ? 'bg-[var(--color-card)] text-[var(--color-accent)] shadow-xs'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              }`}
              title="Heading 2 (24px)"
            >
              H2
            </button>
            <button
              onClick={() => handleApplyHeading(3)}
              className={`py-1 rounded text-center font-bold text-[11px] transition ${
                (textElement.fontSize || 20) >= 18 && (textElement.fontSize || 20) < 22
                  ? 'bg-[var(--color-card)] text-[var(--color-accent)] shadow-xs'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              }`}
              title="Heading 3 (20px)"
            >
              H3
            </button>
            <button
              onClick={() => handleApplyHeading(0)}
              className={`py-1 rounded text-center font-medium text-[11px] transition ${
                (textElement.fontSize || 20) < 18
                  ? 'bg-[var(--color-card)] text-[var(--color-accent)] shadow-xs font-bold'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              }`}
              title="Body text (16px)"
            >
              Body
            </button>
          </div>

          {/* List Options */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--color-paper-2)] border border-[var(--color-rule)]">
            <button
              onClick={() => handleApplyList('bullet')}
              className={`py-1 px-1.5 rounded-lg flex items-center justify-center gap-1.5 text-[11px] font-medium transition ${
                isBulletActive
                  ? 'bg-[var(--color-card)] text-[var(--color-accent)] shadow-xs'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              }`}
              title="Bulleted List"
            >
              <List className="w-3.5 h-3.5" />
              <span>Bullet</span>
            </button>
            <button
              onClick={() => handleApplyList('number')}
              className={`py-1 px-1.5 rounded-lg flex items-center justify-center gap-1.5 text-[11px] font-medium transition ${
                isNumberActive
                  ? 'bg-[var(--color-card)] text-[var(--color-accent)] shadow-xs'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              }`}
              title="Numbered List"
            >
              <ListOrdered className="w-3.5 h-3.5" />
              <span>Number</span>
            </button>
            <button
              onClick={() => handleApplyList('check')}
              className={`py-1 px-1.5 rounded-lg flex items-center justify-center gap-1.5 text-[11px] font-medium transition ${
                isCheckActive
                  ? 'bg-[var(--color-card)] text-[var(--color-accent)] shadow-xs'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              }`}
              title="Checklist Task"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>Task</span>
            </button>
          </div>

          {/* Formatting (Bold/Italic) & Text Alignment */}
          <div className="flex items-center justify-between gap-1.5">
            {/* Bold / Italic */}
            <div className="flex items-center gap-1 bg-[var(--color-paper-2)] p-1 rounded-xl border border-[var(--color-rule)]">
              <button
                onClick={toggleBold}
                className={`p-1.5 rounded-lg transition ${
                  (textElement.fontStyle || '').includes('bold')
                    ? 'bg-[var(--color-card)] text-[var(--color-accent)] shadow-xs font-bold'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                }`}
                title="Bold (Ctrl+B)"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={toggleItalic}
                className={`p-1.5 rounded-lg transition ${
                  (textElement.fontStyle || '').includes('italic')
                    ? 'bg-[var(--color-card)] text-[var(--color-accent)] shadow-xs font-bold'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                }`}
                title="Italic (Ctrl+I)"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Alignment */}
            <div className="flex items-center gap-1 bg-[var(--color-paper-2)] p-1 rounded-xl border border-[var(--color-rule)]">
              <button
                onClick={() => onUpdateElementProperties && onUpdateElementProperties({ align: 'left' })}
                className={`p-1.5 rounded-lg transition ${
                  textElement.align === 'left' || !textElement.align
                    ? 'bg-[var(--color-card)] text-[var(--color-accent)] shadow-xs'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                }`}
                title="Align Left"
              >
                <AlignLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onUpdateElementProperties && onUpdateElementProperties({ align: 'center' })}
                className={`p-1.5 rounded-lg transition ${
                  textElement.align === 'center'
                    ? 'bg-[var(--color-card)] text-[var(--color-accent)] shadow-xs'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                }`}
                title="Align Center"
              >
                <AlignCenter className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onUpdateElementProperties && onUpdateElementProperties({ align: 'right' })}
                className={`p-1.5 rounded-lg transition ${
                  textElement.align === 'right'
                    ? 'bg-[var(--color-card)] text-[var(--color-accent)] shadow-xs'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                }`}
                title="Align Right"
              >
                <AlignRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Font Family Selector */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--color-paper-2)] border border-[var(--color-rule)]">
            {(['sans-serif', 'cursive', 'monospace', 'serif'] as const).map((font) => (
              <button
                key={font}
                onClick={() => onUpdateElementProperties && onUpdateElementProperties({ fontFamily: font })}
                className={`py-1 rounded text-center text-[10px] transition ${
                  (textElement.fontFamily || 'sans-serif') === font
                    ? 'bg-[var(--color-card)] text-[var(--color-accent)] shadow-xs font-semibold'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                }`}
                style={{ fontFamily: font }}
              >
                {font === 'sans-serif' ? 'Sans' : font === 'cursive' ? 'Hand' : font === 'monospace' ? 'Mono' : 'Serif'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Group / Ungroup Quick Actions */}
      {count > 0 && (canGroup || canUngroup) && (
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--color-paper-2)] border border-[var(--color-rule)]">
          <button
            onClick={onGroupSelected}
            disabled={!canGroup}
            className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium transition ${
              canGroup
                ? 'bg-[var(--color-card)] text-[var(--color-ink)] shadow-xs hover:border-[var(--color-accent)] border border-transparent'
                : 'text-[var(--color-muted)] opacity-50 cursor-not-allowed'
            }`}
            title="Group layers together (Ctrl+G)"
          >
            <GroupIcon className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span>Group</span>
          </button>

          <button
            onClick={onUngroupSelected}
            disabled={!canUngroup}
            className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium transition ${
              canUngroup
                ? 'bg-[var(--color-card)] text-[var(--color-ink)] shadow-xs hover:border-[var(--color-accent)] border border-transparent'
                : 'text-[var(--color-muted)] opacity-50 cursor-not-allowed'
            }`}
            title="Ungroup layers (Ctrl+Shift+G)"
          >
            <UngroupIcon className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span>Ungroup</span>
          </button>
        </div>
      )}

      {/* Stroke Color */}
      <div>
        <label className="text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-wider block mb-2">
          Stroke / Color
        </label>
        <div className="flex items-center gap-1.5 flex-wrap">
          {STROKE_PALETTE.map((c) => (
            <button
              key={c.hex}
              onClick={() => setStrokeColor(c.hex)}
              className={`w-5 h-5 rounded-full border transition-transform ${
                strokeColor === c.hex 
                  ? 'scale-115 ring-2 ring-[var(--color-focus)] shadow-xs' 
                  : 'hover:scale-110'
              }`}
              style={{ backgroundColor: c.hex, borderColor: 'var(--color-rule)' }}
              title={c.name}
              aria-label={`Stroke ${c.name}`}
            />
          ))}
        </div>
      </div>

      {/* Fill Color */}
      <div>
        <label className="text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-wider block mb-2">
          Fill
        </label>
        <div className="flex items-center gap-1.5 flex-wrap">
          {FILL_PALETTE.map((c) => (
            <button
              key={c.hex}
              onClick={() => setFillColor(c.hex)}
              className={`w-5 h-5 rounded-full border transition-transform relative ${
                fillColor === c.hex 
                  ? 'scale-115 ring-2 ring-[var(--color-focus)] shadow-xs' 
                  : 'hover:scale-110'
              }`}
              style={{
                backgroundColor: c.hex === 'transparent' ? 'transparent' : c.hex,
                borderColor: 'var(--color-rule)',
              }}
              title={c.name}
              aria-label={`Fill ${c.name}`}
            >
              {c.hex === 'transparent' && (
                <span className="absolute inset-0 flex items-center justify-center text-[10px] text-[var(--color-muted)] font-mono">
                  /
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Stroke Width */}
      <div>
        <label className="text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-wider block mb-2">
          Stroke Width
        </label>
        <div className="flex items-center gap-1.5">
          {[2, 4, 8].map((w) => (
            <button
              key={w}
              onClick={() => setStrokeWidth(w)}
              className={`flex-1 py-1.5 rounded-lg border text-center font-medium transition ${
                strokeWidth === w
                  ? 'bg-[var(--color-accent-subtle)] border-[var(--color-accent)] text-[var(--color-accent)] font-semibold'
                  : 'border-[var(--color-rule)] text-[var(--color-neutral)] hover:bg-[var(--color-paper-2)]'
              }`}
              title={`${w}px Stroke`}
            >
              <div className="flex items-center justify-center h-3">
                <div
                  className="bg-current rounded-full"
                  style={{ width: '18px', height: `${w}px` }}
                />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Duplicate / Delete Actions */}
      {count > 0 && (
        <div className="pt-2 border-t border-[var(--color-rule)] flex items-center justify-between">
          <button
            onClick={onDuplicateSelected}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg hallmark-btn-subtle font-medium text-[11px]"
            title={`Duplicate ${count > 1 ? `${count} layers` : 'layer'} (Ctrl+D)`}
          >
            <Copy className="w-3.5 h-3.5" strokeWidth={1.8} /> 
            <span>Duplicate {count > 1 ? `(${count})` : ''}</span>
          </button>
          <button
            onClick={onDeleteSelected}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] transition font-medium text-[11px]"
            title={`Delete ${count > 1 ? `${count} layers` : 'layer'} (Delete / Backspace)`}
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} /> 
            <span>Delete {count > 1 ? `(${count})` : ''}</span>
          </button>
        </div>
      )}
    </aside>
  );
};
