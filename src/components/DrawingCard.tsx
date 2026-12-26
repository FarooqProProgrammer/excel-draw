import { Copy, MoreHorizontal, PenLine, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import type { Drawing } from '../storage/types';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';

interface Props {
  drawing: Drawing;
  unsynced: boolean;
  list: boolean;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function DrawingCard({ drawing, unsynced, list, onRename, onDuplicate, onDelete }: Props) {
  const edited = new Date(drawing.updatedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <li>
      <Card className={`group relative gap-0 py-0 transition-shadow hover:ring-foreground/25 ${list ? 'flex-row items-center p-2' : ''}`}>
        <Link
          to={`/draw/${drawing.id}`}
          aria-label={`Open ${drawing.title}`}
          className={`relative flex shrink-0 items-center justify-center outline-none focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-inset ${
            drawing.thumbnail ? 'bg-[oklch(97%_0_0)] dark:bg-[oklch(90%_0_0)]' : 'bg-muted/60'
          } ${list ? 'h-14 w-20 rounded-lg' : 'aspect-[16/10]'}`}
        >
          {drawing.thumbnail ? (
            <img src={drawing.thumbnail} alt="" className={`absolute inset-0 size-full object-contain ${list ? 'p-1.5' : 'p-5'}`} />
          ) : (
            <span className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
              <PenLine className="size-5" strokeWidth={1.5} />
              {!list && 'Nothing drawn yet'}
            </span>
          )}
        </Link>
        <div className={`flex min-w-0 flex-1 items-center gap-2 ${list ? 'px-3' : 'border-t py-2.5 pr-2 pl-3.5'}`}>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-medium">{drawing.title}</h3>
            <p className="text-xs text-muted-foreground">Edited {edited}</p>
          </div>
          {unsynced && <Badge variant="destructive">Not saved</Badge>}
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={`Actions for ${drawing.title}`} />}>
              <MoreHorizontal />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem className="py-1.5" onClick={onRename}><Pencil /> Rename</DropdownMenuItem>
              <DropdownMenuItem className="py-1.5" onClick={onDuplicate}><Copy /> Duplicate</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="py-1.5" variant="destructive" onClick={onDelete}><Trash2 /> Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </Card>
    </li>
  );
}
