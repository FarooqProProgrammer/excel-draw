import { Copy, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import type { Drawing } from '../storage/types';

interface Props {
  drawing: Drawing;
  unsynced: boolean;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function DrawingCard({ drawing, unsynced, onRename, onDuplicate, onDelete }: Props) {
  const actions = [
    { label: 'Rename', icon: Pencil, run: onRename },
    { label: 'Duplicate', icon: Copy, run: onDuplicate },
    { label: 'Delete', icon: Trash2, run: onDelete },
  ];
  return (
    <li className="rounded-2xl border border-[var(--color-rule)] bg-[var(--color-card)] overflow-hidden">
      <Link to={`/draw/${drawing.id}`} className="block aspect-[4/3] bg-white p-3" aria-label={`Open ${drawing.title}`}>
        {drawing.thumbnail && <img src={drawing.thumbnail} alt="" className="w-full h-full object-contain" />}
      </Link>
      <div className="p-3 border-t border-[var(--color-rule)]">
        <h2 className="text-sm font-semibold truncate">{drawing.title}</h2>
        <div className="flex items-center justify-between">
          <p className="text-xs text-[var(--color-neutral)]">
            {unsynced ? <span className="text-[var(--color-danger)]">Not synced</span> : new Date(drawing.updatedAt).toLocaleDateString()}
          </p>
          <div className="flex">
            {actions.map(({ label, icon: Icon, run }) => (
              <button key={label} onClick={run} className="p-2 rounded-lg hallmark-btn-subtle" aria-label={`${label} ${drawing.title}`} title={label}>
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </li>
  );
}
