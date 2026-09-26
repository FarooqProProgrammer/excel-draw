import React, { useState } from 'react';
import type { DrawingMetadata } from '../types/drawing';
import { 
  X, 
  Search, 
  FolderOpen, 
  Trash2, 
  Copy, 
  Plus, 
  Cloud, 
  HardDrive, 
  Calendar,
  Sparkles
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <FolderOpen className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">Whiteboards Gallery</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Google Drive & Local Storage whiteboards</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Tabs */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search drawings..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-purple-500 transition"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-200/60 dark:bg-slate-800 p-1 rounded-xl w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('all')}
              className={`flex-1 sm:flex-initial px-3 py-1 text-xs font-semibold rounded-lg transition ${
                activeTab === 'all'
                  ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All ({drawings.length})
            </button>
            <button
              onClick={() => setActiveTab('googledrive')}
              className={`flex-1 sm:flex-initial px-3 py-1 text-xs font-semibold rounded-lg transition ${
                activeTab === 'googledrive'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Google Drive
            </button>
            <button
              onClick={() => setActiveTab('local')}
              className={`flex-1 sm:flex-initial px-3 py-1 text-xs font-semibold rounded-lg transition ${
                activeTab === 'local'
                  ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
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
            className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs rounded-xl transition shadow-md"
          >
            <Plus className="w-3.5 h-3.5" /> New Canvas
          </button>
        </div>

        {/* Grid List */}
        <div className="p-6 overflow-y-auto flex-1">
          {filteredDrawings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-2">
                <Sparkles className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-700 dark:text-slate-300 text-sm">No drawings found</h4>
              <p className="text-xs text-slate-400 mt-0.5">Start drawing to automatically save your work!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {filteredDrawings.map((drawing) => {
                const isActive = drawing.id === activeDrawingId;
                return (
                  <div
                    key={drawing.id}
                    className={`flex flex-col justify-between p-3.5 rounded-2xl border transition-all ${
                      isActive
                        ? 'bg-purple-50/70 dark:bg-purple-950/40 border-purple-500 ring-2 ring-purple-500/20'
                        : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700/80 hover:border-purple-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-2">
                        <span className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                          {drawing.source === 'googledrive' ? (
                            <>
                              <Cloud className="w-3 h-3 text-blue-500" /> Google Drive
                            </>
                          ) : (
                            <>
                              <HardDrive className="w-3 h-3 text-indigo-500" /> Local
                            </>
                          )}
                        </span>
                        {isActive && (
                          <span className="text-[9px] font-bold text-purple-600 dark:text-purple-400 uppercase">
                            Active
                          </span>
                        )}
                      </div>

                      <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs truncate mb-1">
                        {drawing.title}
                      </h4>

                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Calendar className="w-3 h-3" />
                        <span>{formatDate(drawing.updatedAt)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 dark:border-slate-700/60">
                      <button
                        onClick={() => {
                          onSelectDrawing(drawing.id);
                          onClose();
                        }}
                        className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white font-semibold text-[11px] rounded-lg transition"
                      >
                        Open
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onDuplicateDrawing(drawing.id)}
                          title="Duplicate"
                          className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteDrawing(drawing.id)}
                          title="Delete"
                          className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600"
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
