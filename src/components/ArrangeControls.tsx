import {
  AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical,
  AlignHorizontalDistributeCenter, AlignStartHorizontal, AlignStartVertical,
  AlignVerticalDistributeCenter, BringToFront, Lock, LockOpen, SendToBack,
} from 'lucide-react';
import type { Align } from '../lib/arrange';

export type LineStyle = 'solid' | 'dashed' | 'dotted';

export const dashFor = (style: LineStyle, width: number) =>
  style === 'dashed' ? [width * 3, width * 2.5] : style === 'dotted' ? [width, width * 1.6] : undefined;

interface Props {
  lineStyle: LineStyle;
  onLineStyle: (style: LineStyle) => void;
  count: number;
  locked: boolean;
  onOrder: (to: 'front' | 'back') => void;
  onLock: () => void;
  onAlign: (to: Align) => void;
  onDistribute: (axis: 'x' | 'y') => void;
}

const ALIGN = [
  ['left', 'Align left', AlignStartVertical],
  ['center', 'Align centres', AlignCenterVertical],
  ['right', 'Align right', AlignEndVertical],
  ['top', 'Align top', AlignStartHorizontal],
  ['middle', 'Align middles', AlignCenterHorizontal],
  ['bottom', 'Align bottom', AlignEndHorizontal],
] as const;

export function ArrangeControls({ lineStyle, onLineStyle, count, locked, onOrder, onLock, onAlign, onDistribute }: Props) {
  return (
    <>
      <div>
        <p className="text-xs font-semibold mb-2">Line style</p>
        <div className="grid grid-cols-3 gap-1.5">
          {(['solid', 'dashed', 'dotted'] as const).map((style) => (
            <button key={style} type="button" aria-pressed={lineStyle === style} aria-label={`${style} line`} title={style} onClick={() => onLineStyle(style)} className={`h-8 flex items-center justify-center rounded-lg border ${lineStyle === style ? 'border-[var(--color-accent)] bg-[var(--color-accent-subtle)] text-[var(--color-accent)]' : 'border-[var(--color-rule)]'}`}>
              <span className="w-8 border-t-2 border-current" style={{ borderTopStyle: style }} />
            </button>
          ))}
        </div>
      </div>

      {count > 0 && (
        <div>
          <p className="text-xs font-semibold mb-2">Arrange</p>
          <div className="flex gap-1">
            <button type="button" className="icon-btn" onClick={() => onOrder('front')} title="Bring to front (Ctrl+])" aria-label="Bring to front"><BringToFront className="w-4 h-4" /></button>
            <button type="button" className="icon-btn" onClick={() => onOrder('back')} title="Send to back (Ctrl+[)" aria-label="Send to back"><SendToBack className="w-4 h-4" /></button>
            <button type="button" className="icon-btn" onClick={onLock} aria-pressed={locked} title={locked ? 'Unlock (Ctrl+Shift+L)' : 'Lock (Ctrl+Shift+L)'} aria-label={locked ? 'Unlock' : 'Lock'}>
              {locked ? <Lock className="w-4 h-4" /> : <LockOpen className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      {count > 1 && (
        <div>
          <p className="text-xs font-semibold mb-2">Align</p>
          <div className="grid grid-cols-6 gap-0.5 md:grid-cols-4">
            {ALIGN.map(([to, label, Icon]) => (
              <button key={to} type="button" className="icon-btn" onClick={() => onAlign(to)} title={label} aria-label={label}><Icon className="w-4 h-4" /></button>
            ))}
            <button type="button" className="icon-btn" disabled={count < 3} onClick={() => onDistribute('x')} title="Space evenly across (3 or more)" aria-label="Space evenly across"><AlignHorizontalDistributeCenter className="w-4 h-4" /></button>
            <button type="button" className="icon-btn" disabled={count < 3} onClick={() => onDistribute('y')} title="Space evenly down (3 or more)" aria-label="Space evenly down"><AlignVerticalDistributeCenter className="w-4 h-4" /></button>
          </div>
        </div>
      )}
    </>
  );
}
