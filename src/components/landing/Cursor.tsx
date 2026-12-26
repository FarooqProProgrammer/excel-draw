import { useEffect, useRef } from 'react';

/** A dot on the pointer with a ring trailing it. Mouse only. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    const at = { x: -100, y: -100 };
    const lag = { x: -100, y: -100 };
    let frame = 0;
    const move = (e: PointerEvent) => {
      at.x = e.clientX;
      at.y = e.clientY;
      dot.current!.style.transform = `translate(${at.x}px, ${at.y}px)`;
      // The ring would cover the words on the board's cards.
      ring.current!.hidden = Boolean((e.target as Element).closest('[data-board]'));
      ring.current!.dataset.over = String(Boolean((e.target as Element).closest('a, button, summary, canvas[role=img]')));
    };
    const loop = () => {
      lag.x += (at.x - lag.x) * 0.18;
      lag.y += (at.y - lag.y) * 0.18;
      ring.current!.style.transform = `translate(${lag.x}px, ${lag.y}px)`;
      frame = requestAnimationFrame(loop);
    };
    addEventListener('pointermove', move);
    frame = requestAnimationFrame(loop);
    return () => {
      removeEventListener('pointermove', move);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div aria-hidden="true" className="ec-cursor">
      <div ref={ring} className="ec-ring" />
      <div ref={dot} className="ec-dot" />
    </div>
  );
}
