// Moved out of App.tsx unchanged; see the commit history there for earlier changes.
import { type WaterPlan, parseWaterPlanFile, serializeWaterPlanFile, isAutoSavedWaterPlan } from './waterPlans';
import { useState, useRef } from 'react';
import { Save, X, Check, RotateCcw, Download, Trash2, Upload } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useDialogDismiss } from './useDialogDismiss';

export function WaterPlanManager({
  plans,
  open,
  onOpen,
  onClose,
  onSave,
  onRestore,
  onDuplicate,
  onRename,
  onDelete,
  onImport,
}: {
  plans: WaterPlan[];
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSave: (name: string) => WaterPlan | null;
  onRestore: (plan: WaterPlan) => void;
  onDuplicate: (plan: WaterPlan) => WaterPlan;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onImport: (plan: WaterPlan) => void;
}) {
  const dialogRef = useDialogDismiss<HTMLElement>(open, onClose);
  const [name, setName] = useState('');
  const [restoreId, setRestoreId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameName, setRenameName] = useState('');
  const [importError, setImportError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = () => {
    const plan = onSave(name);
    if (plan) setName('');
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const imported = parseWaterPlanFile(await file.text());
    if (!imported) {
      setImportError(true);
      return;
    }
    setImportError(false);
    onImport(imported);
  };

  const handleExport = (plan: WaterPlan) => {
    const blob = new Blob([serializeWaterPlanFile(plan)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${plan.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'water-plan'}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        className="app-header__sessions inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-white/20 bg-black/15 px-2.5 py-2 text-xs font-semibold text-white/85 transition hover:border-white/40 hover:bg-white/15 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/70 focus:ring-offset-2 focus:ring-offset-transparent sm:min-h-0 sm:py-1.5"
        aria-label={`Open saved calculator sessions${plans.length ? `, ${plans.length} saved` : ''}`}
        title="Save and restore the entire calculator session"
      >
        <Save className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Sessions</span>
        {plans.length > 0 && (
          <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] tabular-nums text-white/80">
            {plans.length}
          </span>
        )}
      </button>

      {open && createPortal(
        <div
          className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-slate-950/75 p-3 backdrop-blur-sm sm:items-center sm:p-6"
          role="presentation"
          onClick={onClose}
        >
          <section
            ref={dialogRef}
            tabIndex={-1}
            className="my-2 flex max-h-[calc(100dvh-1rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cyan-300/25 bg-slate-900 shadow-2xl shadow-slate-950/70 outline-none sm:my-0 sm:max-h-[calc(100dvh-3rem)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="water-plans-title"
            onClick={event => event.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-3 border-b border-cyan-300/15 bg-gradient-to-r from-cyan-500/10 via-indigo-500/10 to-transparent px-4 py-4 sm:px-5">
              <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-200/70">Reusable sessions</div>
              <h2 id="water-plans-title" className="mt-1 text-lg font-semibold text-white">Saved calculator sessions</h2>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-400">
                Save the entire calculator session — workspace, recipe, waters, targets, salts, and settings — as a reusable snapshot.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                aria-label="Close saved water plans"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            <div className="space-y-3 overflow-y-auto p-4 sm:p-5">
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">Save current session as a new snapshot</div>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={name}
                    onChange={event => setName(event.target.value)}
                    onKeyDown={event => {
                      if (event.key === 'Enter') handleSave();
                    }}
                    placeholder="e.g. Bright washed coffee session"
                    className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-700/70 bg-slate-950/50 px-3 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-emerald-300/60 focus:ring-2 focus:ring-emerald-300/30"
                    aria-label="New calculator session name"
                  />
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={!name.trim()}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    Save session
                  </button>
                </div>
              </div>

              {importError && (
                <div className="rounded-lg border border-rose-400/25 bg-rose-500/[0.08] px-3 py-2 text-[11px] text-rose-200">
                  That file is not a valid Coffee Water plan.
                </div>
              )}

              {plans.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-700/80 bg-slate-950/25 px-4 py-8 text-center">
                  <div className="text-sm font-semibold text-slate-300">No saved sessions yet</div>
                  <p className="mt-1 text-xs text-slate-500">Name the current session above to keep it as a reusable snapshot.</p>
                </div>
              ) : (
                <div className="space-y-2">
                   {plans.map(plan => {
                     const autoSaved = isAutoSavedWaterPlan(plan);
                     return (
                     <article
                       key={plan.id}
                       className={`water-plan-card rounded-xl border p-3 ${
                         autoSaved
                           ? 'water-plan-card--autosaved border-sky-300/35 bg-sky-500/[0.07]'
                           : 'border-slate-700/70 bg-slate-950/35'
                       }`}
                     >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                         <div className="flex min-w-0 items-start gap-2.5">
                           <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                             autoSaved
                               ? 'border-sky-300/35 bg-sky-400/15 text-sky-200'
                               : 'border-indigo-300/25 bg-indigo-400/10 text-indigo-200'
                           }`}>
                             <Save className="h-3.5 w-3.5" aria-hidden="true" />
                           </div>
                           <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <div className="truncate text-sm font-semibold text-slate-100">{plan.name}</div>
                             {autoSaved && (
                              <span className="shrink-0 rounded-full border border-sky-300/30 bg-sky-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-sky-200">
                                 Live draft
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                             {autoSaved ? 'Continuously saved' : `${plan.snapshot.nerdLevel} · Reusable snapshot`} · Updated {new Date(plan.updatedAt).toLocaleDateString()}
                          </div>
                           </div>
                        </div>
                         <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                          {renameId === plan.id ? (
                            <>
                              <input
                                type="text"
                                value={renameName}
                                onChange={event => setRenameName(event.target.value)}
                                onKeyDown={event => {
                                  if (event.key === 'Enter' && renameName.trim()) {
                                    onRename(plan.id, renameName);
                                    setRenameId(null);
                                  }
                                }}
                                className="min-h-9 w-40 rounded-lg border border-sky-300/40 bg-slate-950/70 px-2.5 text-[11px] text-slate-100 outline-none focus:ring-2 focus:ring-sky-300/30"
                                aria-label={`Rename ${plan.name}`}
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (!renameName.trim()) return;
                                  onRename(plan.id, renameName);
                                  setRenameId(null);
                                }}
                                disabled={!renameName.trim()}
                                className="inline-flex min-h-9 items-center rounded-lg bg-sky-500/20 px-2.5 text-[11px] font-semibold text-sky-100 ring-1 ring-sky-300/30 transition hover:bg-sky-500/30 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setRenameId(null)}
                                className="inline-flex min-h-9 items-center rounded-lg border border-slate-700/70 px-2.5 text-[11px] text-slate-400 transition hover:bg-slate-800 hover:text-white"
                              >
                                Cancel
                              </button>
                            </>
                          ) : restoreId === plan.id ? (
                            <>
                              <span className="mr-1 text-[10px] text-amber-200">Replace current setup?</span>
                              <button
                                type="button"
                                onClick={() => onRestore(plan)}
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-amber-500/20 px-2.5 text-[11px] font-semibold text-amber-100 ring-1 ring-amber-300/30 transition hover:bg-amber-500/30"
                              >
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                Restore
                              </button>
                              <button
                                type="button"
                                onClick={() => setRestoreId(null)}
                                className="inline-flex min-h-9 items-center rounded-lg border border-slate-700/70 px-2.5 text-[11px] text-slate-400 transition hover:bg-slate-800 hover:text-white"
                              >
                                Cancel
                              </button>
                            </>
                          ) : deleteId === plan.id ? (
                            <>
                              <span className="mr-1 text-[10px] text-rose-200">Delete this plan?</span>
                              <button
                                type="button"
                                onClick={() => {
                                  onDelete(plan.id);
                                  setDeleteId(null);
                                }}
                                className="inline-flex min-h-9 items-center rounded-lg bg-rose-500/20 px-2.5 text-[11px] font-semibold text-rose-100 ring-1 ring-rose-300/30 transition hover:bg-rose-500/30"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteId(null)}
                                className="inline-flex min-h-9 items-center rounded-lg border border-slate-700/70 px-2.5 text-[11px] text-slate-400 transition hover:bg-slate-800 hover:text-white"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => setRestoreId(plan.id)}
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-cyan-500/15 px-2.5 text-[11px] font-semibold text-cyan-100 ring-1 ring-cyan-300/25 transition hover:bg-cyan-500/25"
                              >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                Restore
                              </button>
                              <button
                                type="button"
                                onClick={() => onDuplicate(plan)}
                                className="inline-flex min-h-9 items-center rounded-lg border border-slate-700/70 px-2.5 text-[11px] text-slate-300 transition hover:bg-slate-800 hover:text-white"
                              >
                                Duplicate
                              </button>
                               {!autoSaved && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRenameId(plan.id);
                                    setRenameName(plan.name);
                                    setRestoreId(null);
                                    setDeleteId(null);
                                  }}
                                  className="inline-flex min-h-9 items-center rounded-lg border border-slate-700/70 px-2.5 text-[11px] text-slate-300 transition hover:bg-slate-800 hover:text-white"
                                >
                                  Rename
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleExport(plan)}
                                className="inline-flex min-h-9 items-center justify-center rounded-lg border border-slate-700/70 px-2.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                                aria-label={`Export ${plan.name}`}
                                title="Export plan"
                              >
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                               {!autoSaved && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteId(plan.id)}
                                  className="inline-flex min-h-9 items-center justify-center rounded-lg border border-slate-700/70 px-2.5 text-slate-400 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200"
                                  aria-label={`Delete ${plan.name}`}
                                  title="Delete plan"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                     </article>
                     );
                   })}
                </div>
              )}
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700/60 px-4 py-3 sm:px-5">
              <span className="text-[10px] text-slate-500">Plans stay in this browser unless exported.</span>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImport}
                  className="hidden"
                  aria-label="Import a water plan file"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700/70 px-2.5 text-[11px] font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Import plan
                </button>
              </div>
            </footer>
          </section>
        </div>,
        document.body,
      )}
    </>
  );
}
