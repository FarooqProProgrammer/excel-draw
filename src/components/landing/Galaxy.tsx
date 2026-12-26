import { useEffect, useRef } from 'react';

const COLOURS = ['#ff7a45', '#5fe3d0', '#9db8ff'];

/** A slow swirl of particles that leans away from the pointer. Purely decorative. */
export function Galaxy() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const context = canvas.getContext('2d')!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dots = Array.from({ length: 900 }, (_, i) => ({
      angle: Math.random() * Math.PI * 2,
      radius: 0.12 + Math.random() ** 0.7 * 0.9,
      size: Math.random() * 1.8 + 0.4,
      colour: COLOURS[i % COLOURS.length],
    }));
    const pointer = { x: -1e4, y: -1e4 };
    let width = 0;
    let height = 0;
    let frame = 0;

    function draw(time: number) {
      context.clearRect(0, 0, width, height);
      for (const d of dots) {
        const angle = d.angle + (time * 0.00004) / d.radius;
        let x = width / 2 + Math.cos(angle) * d.radius * width * 0.6;
        let y = height / 2 + Math.sin(angle) * d.radius * height * 0.45;
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const near = Math.max(0, 1 - Math.hypot(dx, dy) / 160);
        x += dx * near * 0.5;
        y += dy * near * 0.5;
        context.globalAlpha = 0.25 + near * 0.7 + (1 - d.radius) * 0.35;
        context.fillStyle = d.colour;
        context.fillRect(x, y, d.size, d.size);
      }
    }

    function size() {
      const ratio = Math.min(devicePixelRatio, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(0);
    }

    const loop = (time: number) => {
      draw(time);
      frame = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = e.clientX - box.left;
      pointer.y = e.clientY - box.top;
    };

    const watch = new ResizeObserver(size);
    watch.observe(canvas);
    // Only animate while the hero is on screen.
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !still) frame = requestAnimationFrame(loop);
    });
    seen.observe(canvas);
    addEventListener('pointermove', move);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      seen.disconnect();
      removeEventListener('pointermove', move);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 size-full pointer-events-none" />;
}
