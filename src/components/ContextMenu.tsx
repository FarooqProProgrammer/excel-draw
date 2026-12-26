import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';

export interface MenuItem {
  label: string;
  keys: string;
  run: () => void;
  disabled: boolean;
  divider?: boolean;
}

export function ContextMenu({ x, y, items, onClose }: { x: number; y: number; items: MenuItem[]; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });

  // Keep the menu inside the window.
  useLayoutEffect(() => {
    const { offsetWidth: w, offsetHeight: h } = ref.current!;
    setPos({ x: Math.min(x, window.innerWidth - w - 8), y: Math.max(8, Math.min(y, window.innerHeight - h - 8)) });
    ref.current!.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
  }, [x, y]);

  useEffect(() => {
    const outside = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && onClose();
    window.addEventListener('pointerdown', outside, true);
    return () => window.removeEventListener('pointerdown', outside, true);
  }, [onClose]);

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') return onClose();
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const buttons = [...ref.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const step = e.key === 'ArrowDown' ? 1 : -1;
    const next = (buttons.indexOf(document.activeElement as HTMLButtonElement) + step + buttons.length) % buttons.length;
    buttons[next]?.focus();
  }

  return (
    <div ref={ref} role="menu" onKeyDown={onKeyDown} className="dock fixed z-50 w-56 max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-xl p-1 !shadow-[var(--shadow-popover)]" style={{ left: pos.x, top: pos.y }}>
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          role="menuitem"
          disabled={item.disabled}
          onClick={() => {
            item.run();
            onClose();
          }}
          className={`flex w-full items-center justify-between gap-4 rounded-md px-2.5 py-1.5 text-sm text-left hover:enabled:bg-[var(--color-paper-2)] focus-visible:bg-[var(--color-paper-2)] outline-none disabled:opacity-40 ${item.divider ? 'border-t border-[var(--color-rule)]' : ''}`}
        >
          {item.label}
          <span className="text-xs text-[var(--color-muted)]">{item.keys}</span>
        </button>
      ))}
    </div>
  );
}
