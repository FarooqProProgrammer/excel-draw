import { useEffect, useRef } from 'react';

const COLOURS = ['#ff7a45', '#5fe3d0', '#9db8ff', '#f2eee8'];

interface Ball { x: number; y: number; vx: number; vy: number; r: number; label: string; colour: string }

/** Tools as balls you can grab and throw. */
export function BallPit({ labels }: { labels: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const context = canvas.getContext('2d')!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let frame = 0;
    let held: Ball | null = null;
    let balls: Ball[] = [];

    function step() {
      for (const b of balls) {
        if (b === held) continue;
        b.vy += 0.45;
        b.vx *= 0.995;
        b.x += b.vx;
        b.y += b.vy;
      }
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < balls.length; i++) {
          const a = balls[i];
          for (let j = i + 1; j < balls.length; j++) {
            const b = balls[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy) || 1;
            const overlap = a.r + b.r - dist;
            if (overlap <= 0) continue;
            const nx = dx / dist;
            const ny = dy / dist;
            const share = a === held ? 0 : b === held ? 1 : 0.5;
            a.x -= nx * overlap * share;
            a.y -= ny * overlap * share;
            b.x += nx * overlap * (1 - share);
            b.y += ny * overlap * (1 - share);
            const push = ((b.vx - a.vx) * nx + (b.vy - a.vy) * ny) * 0.6;
            if (push < 0) {
              a.vx += nx * push; a.vy += ny * push;
              b.vx -= nx * push; b.vy -= ny * push;
            }
          }
          if (a.x < a.r) { a.x = a.r; a.vx = Math.abs(a.vx) * 0.6; }
          if (a.x > width - a.r) { a.x = width - a.r; a.vx = -Math.abs(a.vx) * 0.6; }
          if (a.y > height - a.r) { a.y = height - a.r; a.vy = -Math.abs(a.vy) * 0.4; a.vx *= 0.96; }
        }
      }
    }

    function paint() {
      context.clearRect(0, 0, width, height);
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      for (const b of balls) {
        context.beginPath();
        context.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        context.fillStyle = b.colour;
        context.fill();
        context.fillStyle = '#07080b';
        let size = b.r * 0.42;
        context.font = `700 ${size}px "Mona Sans Variable", sans-serif`;
        size *= Math.min(1, (b.r * 1.7) / context.measureText(b.label).width);
        context.font = `700 ${size}px "Mona Sans Variable", sans-serif`;
        context.fillText(b.label, b.x, b.y);
      }
    }

    function reset() {
      const ratio = Math.min(devicePixelRatio, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const r = Math.max(30, Math.min(62, width / 18));
      balls = labels.map((label, i) => ({
        label,
        colour: COLOURS[i % COLOURS.length],
        r,
        x: r + ((i * r * 2.3) % Math.max(1, width - r * 2)),
        y: -i * r * 0.9,
        vx: (i % 2 ? 1 : -1) * 2,
        vy: 0,
      }));
      // Without motion, settle the pile before the first paint.
      if (still) for (let i = 0; i < 600; i++) step();
      paint();
    }

    const loop = () => {
      step();
      paint();
      frame = requestAnimationFrame(loop);
    };
    const at = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const down = (e: PointerEvent) => {
      const p = at(e);
      held = balls.find((b) => Math.hypot(b.x - p.x, b.y - p.y) < b.r) ?? null;
      if (held) canvas.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const p = at(e);
      held.vx = p.x - held.x;
      held.vy = p.y - held.y;
      held.x = p.x;
      held.y = p.y;
      if (still) paint();
    };
    const up = () => (held = null);
    // A finger on a ball drags it; anywhere else it still scrolls the page.
    const touch = (e: TouchEvent) => held && e.preventDefault();

    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('touchmove', touch, { passive: false });
    const watch = new ResizeObserver(reset);
    watch.observe(canvas);
    // The balls start falling when the pit scrolls into view.
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !still) frame = requestAnimationFrame(loop);
    }, { threshold: 0.2 });
    seen.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      seen.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('touchmove', touch);
    };
  }, [labels]);

  return <canvas ref={ref} role="img" aria-label={`Drawing tools: ${labels.join(', ')}`} className="block w-full h-[30rem] cursor-grab active:cursor-grabbing" />;
}
