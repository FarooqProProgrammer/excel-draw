/* Hallmark · component: drawings-gallery-modal · genre: modern-minimal · theme: Coral-Soft
 * states: default · hover · focus · active · disabled
 * contrast: pass (48)
 */
import React, { useState } from 'react';
import type { DrawingMetadata } from '../types/drawing';
import { 
  X, 
  Search, 
  FolderKanban, 
  Trash2, 
  Copy, 
  Plus, 
  Cloud, 
  HardDrive, 
  Calendar
} from 'lucide-react';

interface MyDrawingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  drawings: DrawingMetadata[];
  activeDrawingId?: string;
  onSelectDrawing: (id: string) => void;
  onNewDrawing: () => void;
  onDeleteDrawing: (id: string) => void;
  onDuplicateDrawing: (id: string) => void;
}

export const MyDrawingsModal: React.FC<MyDrawingsModalProps> = ({
  isOpen,
  onClose,
  drawings,
  activeDrawingId,
  onSelectDrawing,
  onNewDrawing,
  onDeleteDrawing,
  onDuplicateDrawing,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'googledrive' | 'local'>('all');

  if (!isOpen) return null;

  const filteredDrawings = drawings.filter((d) => {
    const matchesSearch = d.title.toLowerCase().includes(searchTerm.toLowerCase());
    if (activeTab === 'googledrive') return matchesSearch && d.source === 'googledrive';
    if (activeTab === 'local') return matchesSearch && d.source === 'local';
    return matchesSearch;
  });

  const formatDate = (timestamp: number) => {
    try {
      return new Date(timestamp).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'Recently';
    }
  };

  return (
    <div 
      role="dialog"
      aria-modal="true"
      aria-labelledby="library-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--color-ink)]/30 backdrop-blur-xs select-none"
    >
      <div className="w-full max-w-2xl bg-[var(--color-card)] rounded-2xl shadow-popover border border-[var(--color-rule)] overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-rule)]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[var(--color-paper-2)] text-[var(--color-ink)]">
              <FolderKanban className="w-4 h-4" strokeWidth={2} />
            </div>
            <div>
              <h3 id="library-modal-title" className="font-semibold text-[var(--color-ink)] text-sm tracking-tight">
                Whiteboards Library
              </h3>
              <p className="text-[11px] text-[var(--color-muted)]">Sketches stored in Google Drive and local cache</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hallmark-btn-subtle"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="p-3.5 border-b border-[var(--color-rule)] flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-[var(--color-paper-2)]/60">
          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--color-muted)]" />
            <input
              type="text"
              placeholder="Search sketches…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-[var(--color-card)] border border-[var(--color-rule)] rounded-xl text-xs text-[var(--color-ink)] outline-none focus:ring-1 focus:ring-[var(--color-focus)] transition"
            />
          </div>

          <div className="flex items-center gap-1 bg-[var(--color-paper-2)] p-0.5 rounded-xl border border-[var(--color-rule)] w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('all')}
              className={`flex-1 sm:flex-initial px-3 py-1 text-xs font-medium rounded-lg transition ${
                activeTab === 'all'
                  ? 'bg-[var(--color-card)] text-[var(--color-ink)] font-semibold shadow-xs'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              All ({drawings.length})
            </button>
            <button
              onClick={() => setActiveTab('googledrive')}
              className={`flex-1 sm:flex-initial px-3 py-1 text-xs font-medium rounded-lg transition ${
                activeTab === 'googledrive'
                  ? 'bg-[var(--color-card)] text-[var(--color-accent)] font-semibold shadow-xs'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              Drive
            </button>
            <button
              onClick={() => setActiveTab('local')}
              className={`flex-1 sm:flex-initial px-3 py-1 text-xs font-medium rounded-lg transition ${
                activeTab === 'local'
                  ? 'bg-[var(--color-card)] text-[var(--color-ink)] font-semibold shadow-xs'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              Local
            </button>
          </div>

          <button
            onClick={() => {
              onNewDrawing();
              onClose();
            }}
            className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3 py-1.5 hallmark-btn-primary rounded-xl text-xs font-semibold shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" /> 
            <span>New Canvas</span>
          </button>
        </div>

        {/* Sketches Grid */}
        <div className="p-5 overflow-y-auto flex-1">
          {filteredDrawings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-10 h-10 rounded-xl bg-[var(--color-paper-2)] flex items-center justify-center text-[var(--color-muted)] mb-2">
                <FolderKanban className="w-5 h-5" />
              </div>
              <h4 className="font-semibold text-[var(--color-ink)] text-xs">No sketches found</h4>
              <p className="text-[11px] text-[var(--color-muted)] mt-0.5">Start drawing to automatically record your sketches</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {filteredDrawings.map((drawing) => {
                const isActive = drawing.id === activeDrawingId;
                return (
                  <div
                    key={drawing.id}
                    className={`flex flex-col justify-between p-3.5 rounded-xl border transition ${
                      isActive
                        ? 'bg-[var(--color-accent-subtle)] border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]'
                        : 'bg-[var(--color-card)] border-[var(--color-rule)] hover:border-[var(--color-neutral)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-2">
                        <span className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded-md bg-[var(--color-paper-2)] text-[var(--color-neutral)]">
                          {drawing.source === 'googledrive' ? (
                            <>
                              <Cloud className="w-3 h-3 text-[var(--color-accent)]" /> Google Drive
                            </>
                          ) : (
                            <>
                              <HardDrive className="w-3 h-3" /> Local Storage
                            </>
                          )}
                        </span>
                        {isActive && (
                          <span className="text-[9px] font-bold text-[var(--color-accent)] uppercase tracking-wider">
                            Active
                          </span>
                        )}
                      </div>

                      <h4 className="font-semibold text-[var(--color-ink)] text-xs truncate mb-1">
                        {drawing.title}
                      </h4>

                      <div className="flex items-center gap-1 text-[10px] text-[var(--color-muted)]">
                        <Calendar className="w-3 h-3" />
                        <span>{formatDate(drawing.updatedAt)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-[var(--color-rule)]">
                      <button
                        onClick={() => {
                          onSelectDrawing(drawing.id);
                          onClose();
                        }}
                        className="px-2.5 py-1 hallmark-btn-primary rounded-lg text-[11px] font-semibold"
                      >
                        Open
                      </button>

                      <div className="flex items-center gap-0.5">
                        <button
                          onClick={() => onDuplicateDrawing(drawing.id)}
                          title="Duplicate Sketch"
                          className="p-1 rounded-md hallmark-btn-subtle"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteDrawing(drawing.id)}
                          title="Delete Sketch"
                          className="p-1 rounded-md text-[var(--color-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
