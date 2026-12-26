import { AlertCircle, Check, Download, Loader2 } from 'lucide-react';
import type { SaveStatus } from '../storage/autosave';
import { useSession } from '../auth/session';
import { AccountButton } from './AccountButton';
import { ThemeToggle } from './ThemeToggle';

interface Props {
  saveStatus: SaveStatus;
  onRetry: () => void;
  onOpenExport: () => void;
}

export function HeaderRight({ saveStatus, onRetry, onOpenExport }: Props) {
  const { userId } = useSession();
  return (
    <div aria-label="Canvas actions" className="flex items-center gap-1 p-1 rounded-2xl hallmark-dock text-xs">
      <div role="status" className="px-2 text-[11px] font-medium">
        {saveStatus === 'saving' && (
          <span className="flex items-center gap-1.5 text-[var(--color-neutral)]">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span className="max-sm:sr-only">Saving…</span>
          </span>
        )}
        {saveStatus === 'saved' && (
          <span className="flex items-center gap-1.5 text-[var(--color-neutral)]">
            <Check className="w-3 h-3" />
            <span className="max-sm:sr-only">{userId ? 'Saved' : 'Saved in this browser'}</span>
          </span>
        )}
        {saveStatus === 'error' && (
          <button onClick={onRetry} className="flex items-center gap-1.5 text-[var(--color-danger)] underline">
            <AlertCircle className="w-3 h-3" /> Not saved, retry
          </button>
        )}
      </div>
      <ThemeToggle />
      <button onClick={onOpenExport} className="flex items-center gap-1.5 px-3 py-1.5 hallmark-btn-primary rounded-xl font-semibold" aria-label="Export drawing">
        <Download className="w-3.5 h-3.5" />
        <span className="max-sm:hidden">Export</span>
      </button>
      <AccountButton />
    </div>
  );
}
