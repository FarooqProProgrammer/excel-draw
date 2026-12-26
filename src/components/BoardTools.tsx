/** Board-wide extras: stamps, timer, find, minimap and presentation. */
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Map as MapIcon, Play, Search, Smile, Timer, X } from 'lucide-react';
import { boardImage, boundsOf, fitViewport } from '../lib/board';
import type { CanvasElement, CanvasViewport } from '../types/canvas';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';

const STAMPS = ['👍', '👎', '❤️', '⭐', '✅', '❌', '❓', '💡', '🔥', '🎉', '👀', '🚩'];

function Countdown() {
  const [end, setEnd] = useState<number | null>(null);
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (!end) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [end]);

  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={end ? 'btn btn-sm btn-secondary !px-2 tabular-nums' : 'icon-btn'} aria-label="Timer" title="Timer">
        {end ? (left ? clock : 'Time’s up') : <Timer className="w-4 h-4" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        {[1, 3, 5, 10, 15].map((minutes) => (
          <DropdownMenuItem key={minutes} className="py-2" onClick={() => { setLeft(minutes * 60); setEnd(Date.now() + minutes * 60_000); }}>
            {minutes} min
          </DropdownMenuItem>
        ))}
        {end && <DropdownMenuItem className="py-2" onClick={() => setEnd(null)}>Stop timer</DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface ToolsProps {
  onStamp: (emoji: string) => void;
  onFind: () => void;
  mapOpen: boolean;
  onToggleMap: () => void;
  onPresent: () => void;
}

export function BoardTools({ onStamp, onFind, mapOpen, onToggleMap, onPresent }: ToolsProps) {
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="icon-btn" aria-label="Add a stamp" title="Stamps">
          <Smile className="w-4 h-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48 grid grid-cols-4">
          {STAMPS.map((emoji) => (
            <DropdownMenuItem key={emoji} className="justify-center text-2xl py-2" onClick={() => onStamp(emoji)}>{emoji}</DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Countdown />
      <button type="button" className="icon-btn" onClick={onFind} title="Find on board (Ctrl+F)" aria-label="Find on board"><Search className="w-4 h-4" /></button>
      <button type="button" className="icon-btn max-sm:!hidden" onClick={onToggleMap} aria-pressed={mapOpen} title="Minimap" aria-label="Minimap"><MapIcon className="w-4 h-4" /></button>
      <button type="button" className="icon-btn" onClick={onPresent} title="Present" aria-label="Present"><Play className="w-4 h-4" /></button>
    </>
  );
}

export function FindBar({ elements, onPick, onClose }: { elements: CanvasElement[]; onPick: (el: CanvasElement) => void; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const needle = query.trim().toLowerCase();
  const hits = needle ? elements.filter((el) => el.text?.toLowerCase().includes(needle)) : [];

  function go(step: number) {
    if (!hits.length) return;
    const next = (index + step + hits.length) % hits.length;
    setIndex(next);
    onPick(hits[next]);
  }

  return (
    <form
      role="search"
      className="dock fixed z-50 top-16 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-xl p-1 w-[min(22rem,calc(100vw-1rem))]"
      onSubmit={(e) => { e.preventDefault(); go(1); }}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <input autoFocus aria-label="Find on board" placeholder="Find on board" className="input !min-h-9 !text-sm !border-0" value={query} onChange={(e) => { setQuery(e.target.value); setIndex(-1); }} />
      <span className="text-xs tabular-nums whitespace-nowrap text-[var(--color-neutral)]">{needle && `${hits.length ? Math.max(index, 0) + 1 : 0}/${hits.length}`}</span>
      <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label="Previous match"><ChevronLeft className="w-4 h-4" /></button>
      <button type="submit" className="icon-btn" aria-label="Next match"><ChevronRight className="w-4 h-4" /></button>
      <button type="button" className="icon-btn" onClick={onClose} aria-label="Close find"><X className="w-4 h-4" /></button>
    </form>
  );
}

export function Minimap({ elements, viewport, setViewport }: { elements: CanvasElement[]; viewport: CanvasViewport; setViewport: (v: CanvasViewport) => void }) {
  const view = { x: -viewport.x / viewport.scale, y: -viewport.y / viewport.scale, width: window.innerWidth / viewport.scale, height: window.innerHeight / viewport.scale };
  const content = boundsOf(elements) ?? view;
  const x = Math.min(content.x, view.x);
  const y = Math.min(content.y, view.y);
  const frame = {
    x,
    y,
    width: Math.max(content.x + content.width, view.x + view.width) - x,
    height: Math.max(content.y + content.height, view.y + view.height) - y,
  };

  return (
    <button
      type="button"
      aria-label="Minimap: click to move there"
      className="dock canvas-surface hidden sm:block fixed z-40 bottom-[4.5rem] left-16 w-52 rounded-xl overflow-hidden p-0"
      style={{ aspectRatio: `${frame.width} / ${frame.height}`, maxHeight: '13rem' }}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const px = frame.x + ((e.clientX - r.left) / r.width) * frame.width;
        const py = frame.y + ((e.clientY - r.top) / r.height) * frame.height;
        setViewport({ scale: viewport.scale, x: window.innerWidth / 2 - px * viewport.scale, y: window.innerHeight / 2 - py * viewport.scale });
      }}
    >
      <img src={boardImage(elements, frame)} alt="" className="absolute inset-0 w-full h-full object-fill" />
      <span
        className="absolute border-2 border-[var(--color-accent)] bg-[var(--color-accent)]/10"
        style={{
          left: `${((view.x - frame.x) / frame.width) * 100}%`,
          top: `${((view.y - frame.y) / frame.height) * 100}%`,
          width: `${(view.width / frame.width) * 100}%`,
          height: `${(view.height / frame.height) * 100}%`,
        }}
      />
    </button>
  );
}

/** Steps through the frames in reading order. With no frames it shows the whole board. */
export function Presentation({ elements, setViewport, onExit }: { elements: CanvasElement[]; setViewport: (v: CanvasViewport) => void; onExit: () => void }) {
  const [slides] = useState(() => {
    const frames = elements.filter((el) => el.type === 'frame').sort((a, b) => a.y - b.y || a.x - b.x);
    return frames.length ? frames.map((f) => [f]) : [elements];
  });
  const [index, setIndex] = useState(0);
  const step = (by: number) => setIndex((i) => Math.min(Math.max(i + by, 0), slides.length - 1));

  useEffect(() => {
    setViewport(fitViewport(slides[index], window.innerWidth, window.innerHeight));
  }, [index, slides, setViewport]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onExit();
      else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); step(-1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <>
      {/* Covers the editor bars; the board stays visible and the laser still works. */}
      <div className="fixed top-0 inset-x-0 h-14 z-50 flex items-center justify-center bg-[var(--color-ink)] text-[var(--color-paper)] text-sm font-semibold">
        {slides[index][0]?.type === 'frame' ? slides[index][0].text : 'Whole board'}
      </div>
      <div className="dock fixed z-50 bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-xl p-1">
        <button type="button" className="icon-btn" onClick={() => step(-1)} disabled={index === 0} aria-label="Previous frame"><ChevronLeft className="w-4 h-4" /></button>
        <span className="text-xs font-semibold tabular-nums px-2">{index + 1} / {slides.length}</span>
        <button type="button" className="icon-btn" onClick={() => step(1)} disabled={index === slides.length - 1} aria-label="Next frame"><ChevronRight className="w-4 h-4" /></button>
        <button type="button" className="btn btn-sm btn-secondary" onClick={onExit}>Exit</button>
      </div>
    </>
  );
}
