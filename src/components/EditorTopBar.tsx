import { useState } from 'react';
import { Link } from 'react-router';
import { AlertCircle, Check, ChevronLeft, Download, Loader2 } from 'lucide-react';
import { useSession } from '../auth/session';
import type { SaveStatus } from '../storage/autosave';
import { AccountButton } from './AccountButton';
import { ThemeToggle } from './ThemeToggle';

interface Props {
  title: string;
  onTitleChange: (title: string) => void;
  saveStatus: SaveStatus;
  onRetry: () => void;
  onOpenExport: () => void;
  /** Extra board actions, shown before the theme switch. */
  children?: React.ReactNode;
}

export function EditorTopBar({ title, onTitleChange, saveStatus, onRetry, onOpenExport, children }: Props) {
  const { userId } = useSession();
  // While the field is focused it shows the draft; otherwise the saved title.
  const [draft, setDraft] = useState<string | null>(null);

  function commit() {
    if (draft?.trim()) onTitleChange(draft.trim());
    setDraft(null);
  }

  return (
    <header className="fixed top-0 inset-x-0 z-40 h-14 flex items-center gap-2 px-2 sm:px-3 border-b border-[var(--color-rule)] bg-[var(--color-card)]">
      <Link to="/dashboard" className="btn btn-sm !px-2 text-[var(--color-neutral)] hover:bg-[var(--color-paper-2)]" aria-label="Back to your drawings">
        <ChevronLeft className="w-4 h-4" />
        <span className="max-md:hidden">Drawings</span>
      </Link>
      <input
        aria-label="Drawing name"
        title="Rename drawing"
        value={draft ?? title}
        onFocus={(e) => {
          setDraft(title);
          e.target.select();
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') {
            setDraft(title);
            e.currentTarget.blur();
          }
        }}
        className="min-w-0 flex-1 sm:flex-none sm:w-72 h-9 px-2 rounded-lg bg-transparent text-sm font-semibold border border-transparent hover:border-[var(--color-rule)] focus:border-[var(--color-focus)] outline-none truncate"
      />

      <div role="status" className="text-xs font-medium text-[var(--color-neutral)] shrink-0">
        {saveStatus === 'saving' && (
          <span className="flex items-center gap-1.5">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span className="max-sm:sr-only">Saving…</span>
          </span>
        )}
        {saveStatus === 'saved' && (
          <span className="flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-[var(--color-success)]" />
            <span className="max-sm:sr-only">{userId ? 'Saved' : 'Saved in this browser'}</span>
          </span>
        )}
        {saveStatus === 'error' && (
          <button type="button" onClick={onRetry} className="flex items-center gap-1.5 text-[var(--color-danger)] underline">
            <AlertCircle className="w-3.5 h-3.5" /> Not saved, retry
          </button>
        )}
      </div>

      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        {children}
        <span className="max-sm:hidden"><ThemeToggle /></span>
        <button type="button" onClick={onOpenExport} className="btn btn-sm btn-primary max-sm:!px-2" aria-label="Export drawing">
          <Download className="w-4 h-4" />
          <span className="max-sm:hidden">Export</span>
        </button>
        <AccountButton />
      </div>
    </header>
  );
}
