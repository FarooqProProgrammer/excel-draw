import { useState } from 'react';
import type { Drawing } from '../storage/types';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';

export function RenameDialog({ drawing, onClose, onRename }: { drawing: Drawing; onClose: () => void; onRename: (title: string) => void }) {
  const [title, setTitle] = useState(drawing.title);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename drawing</DialogTitle>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (title.trim()) onRename(title.trim());
          }}
        >
          <Input autoFocus aria-label="Drawing name" className="h-9" value={title} onChange={(e) => setTitle(e.target.value)} onFocus={(e) => e.target.select()} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={!title.trim()}>Rename</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteDialog({ drawing, onClose, onDelete }: { drawing: Drawing; onClose: () => void; onDelete: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete “{drawing.title}”?</DialogTitle>
          <DialogDescription>This cannot be undone.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="destructive" onClick={onDelete}>Delete drawing</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
