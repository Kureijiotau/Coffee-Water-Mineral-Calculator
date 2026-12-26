// Part of the calculator screen, moved out of App.tsx unchanged.
import type { ReactNode, Dispatch, SetStateAction } from 'react';
import { X } from 'lucide-react';
import { ION_MAP, type IonId } from '@/waterData';
import { newLocalWaterId, type LocalWater } from '@/localWaters';
import { findDuplicateWater } from './waterDuplicates';
import { ionVisualStyle } from './WatermancerIonProfileCard';
import { useDialogDismiss } from './useDialogDismiss';
import { metadataToStrings, communityBrowserNote, COMMUNITY_BROWSER_ION_IDS, communityBrowserIonLabel } from './calculatorScreenShared';

export type CommunityWatersModalProps = {
  addMineralWater: (partial?: { name?: string | undefined; ions?: Partial<Record<import("./waterData").IonId, string>> | undefined; metadata?: Partial<Record<keyof import("./localWaters").WaterMetadata, string>> | undefined; volumeMl?: string | undefined; sourceLocalId?: string | undefined; } | undefined) => import("./watermancerSolver").MineralWaterEntry;
  communityLoading: boolean;
  communityModalOpen: boolean;
  communitySearch: string;
  communitySortDescending: boolean;
  communitySortIon: import("./waterData").IonId | "name";
  communityVisibleWaters: import("./calculatorScreenShared").CommunityWater[];
  communityWaters: import("./calculatorScreenShared").CommunityWater[];
  localWaters: import("./localWaters").LocalWater[];
  saveWaters: (waters: import("./localWaters").LocalWater[]) => void;
  setCommunityModalOpen: Dispatch<SetStateAction<boolean>>;
  setCommunitySearch: Dispatch<SetStateAction<string>>;
  setCommunitySortDescending: Dispatch<SetStateAction<boolean>>;
  setCommunitySortIon: Dispatch<SetStateAction<import("./waterData").IonId | "name">>;
};

export function CommunityWatersModal({ addMineralWater, communityLoading, communityModalOpen, communitySearch, communitySortDescending, communitySortIon, communityVisibleWaters, communityWaters, localWaters, saveWaters, setCommunityModalOpen, setCommunitySearch, setCommunitySortDescending, setCommunitySortIon }: CommunityWatersModalProps): ReactNode {
  const dialogRef = useDialogDismiss<HTMLDivElement>(communityModalOpen, () => setCommunityModalOpen(false));
  return (
    <>{communityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" role="presentation" onClick={() => setCommunityModalOpen(false)}>
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="community-waters-title"
            tabIndex={-1}
            className="w-full max-w-6xl max-h-[86vh] bg-slate-800 rounded-2xl border border-slate-700/60 shadow-2xl overflow-hidden flex flex-col outline-none"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/40 shrink-0">
              <h2 id="community-waters-title" className="text-sm font-semibold text-slate-200">Community waters</h2>
              <button type="button" aria-label="Close" onClick={() => setCommunityModalOpen(false)} className="text-slate-500 hover:text-slate-200 transition p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
            {/* Body */}
            <div className="min-w-0 flex-1 overflow-y-auto p-4">
              {communityLoading ? (
                <p className="text-xs text-slate-500 italic text-center py-8">Loading community waters…</p>
              ) : communityWaters.length === 0 ? (
                <p className="text-xs text-slate-500 italic text-center py-8">No community waters found yet.</p>
              ) : (
                <>
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <label className="flex min-w-[190px] flex-1 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 text-sky-300">
                      <span className="text-base leading-none">⌕</span>
                      <input
                        value={communitySearch}
                        onChange={event => setCommunitySearch(event.target.value)}
                        placeholder="Search water or country…"
                        aria-label="Search community waters"
                        className="w-full bg-transparent text-xs text-slate-200 outline-none placeholder:text-slate-500"
                      />
                    </label>
                    <span className="text-[10px] uppercase tracking-wider text-slate-500">Sort</span>
                    <select
                      value={communitySortIon}
                      onChange={event => {
                        const value = event.target.value;
                        if (value === 'name' || COMMUNITY_BROWSER_ION_IDS.includes(value as IonId)) setCommunitySortIon(value as IonId | 'name');
                      }}
                      aria-label="Sort community waters"
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-300 outline-none"
                    >
                      <option value="name">Name</option>
                      {COMMUNITY_BROWSER_ION_IDS.map(id => <option key={id} value={id}>{communityBrowserIonLabel(id)}</option>)}
                    </select>
                    <button
                      type="button"
                      onClick={() => setCommunitySortDescending(value => !value)}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300 transition hover:border-sky-400/50 hover:text-sky-200"
                      aria-label={`Sort ${communitySortDescending ? 'ascending' : 'descending'}`}
                      title={`Sort ${communitySortDescending ? 'ascending' : 'descending'}`}
                    >
                      {communitySortDescending ? '↓ High' : '↑ Low'}
                    </button>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-slate-700/60 bg-slate-950/30">
                    <div>
                      <div className="hidden grid-cols-[minmax(220px,2fr)_repeat(7,minmax(48px,0.78fr))_minmax(105px,0.95fr)] items-center gap-3 bg-slate-900/80 px-4 py-2 text-[9px] font-semibold uppercase tracking-wider text-slate-500 sm:grid">
                        <span>Water / focus</span>
                        {COMMUNITY_BROWSER_ION_IDS.map(id => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              if (communitySortIon === id) setCommunitySortDescending(value => !value);
                              else {
                                setCommunitySortIon(id);
                                setCommunitySortDescending(true);
                              }
                            }}
                             className="text-left text-[color:var(--ion-fg)] transition hover:brightness-125"
                             style={ionVisualStyle(id)}
                            aria-label={`Sort by ${ION_MAP[id].name}`}
                          >
                            {communityBrowserIonLabel(id)}
                          </button>
                        ))}
                        <span>Action</span>
                      </div>
                      {communityVisibleWaters.map(w => {
                    // Already added from here, or the same water saved under any name.
                    const sameInMyWaters = localWaters.some(l => l.sourceId === w.id) ? null : findDuplicateWater(w, localWaters);
                    const alreadyAdded = localWaters.some(l => l.sourceId === w.id) || sameInMyWaters !== null;
                    const note = communityBrowserNote(w);
                    const strongestNoteIon = note.ionIds.reduce((strongest, id) =>
                      Number(w.ions[id] ?? 0) > Number(w.ions[strongest] ?? 0) ? id : strongest,
                    note.ionIds[0]);
                    const circleIon = communitySortIon === 'name' ? strongestNoteIon : communitySortIon;
                    const circleValue = Number(w.ions[circleIon] ?? 0);
                    const circleColor = ION_MAP[strongestNoteIon].color.bar;
                    const maxIon = (id: IonId) => Math.max(1, ...communityWaters.map(water => Number(water.ions[id] ?? 0)));
                    return (
                      <div key={w.id} className="grid grid-cols-2 items-center gap-x-4 gap-y-3 border-t border-slate-800 px-4 py-3 transition hover:bg-sky-950/20 sm:grid-cols-[minmax(220px,2fr)_repeat(7,minmax(48px,0.78fr))_minmax(105px,0.95fr)] sm:gap-3">
                        <div className="col-span-2 flex min-w-0 items-center gap-3 sm:col-span-1">
                          <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-full border-2 bg-slate-950/70 leading-none" style={{ borderColor: circleColor, boxShadow: `0 0 16px ${circleColor}22` }}>
                            <b className="text-[11px] tabular-nums tracking-tight">{circleValue.toLocaleString(undefined, { maximumFractionDigits: 1 })}</b>
                            <small className="mt-1 text-[7px] leading-none text-slate-500">mg/L</small>
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[10px] font-semibold leading-tight" style={{ color: circleColor }}>
                              <span className="flex shrink-0 gap-0.5">{note.ionIds.map(id => <i key={id} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ION_MAP[id].color.bar }} />)}</span>
                              <span className="truncate">{note.text}</span>
                            </div>
                            <span className="mt-1 block truncate text-xs font-medium text-slate-200">{w.name || `Water #${w.id}`}</span>
                            <span className="mt-1 block truncate text-[10px] text-slate-500">{Object.keys(w.ions).length} ions in profile</span>
                          </div>
                        </div>
                        {COMMUNITY_BROWSER_ION_IDS.map(id => {
                          const value = Number(w.ions[id] ?? 0);
                          return (
                            <div key={id}>
                              <div className="mb-1 h-1 rounded-full bg-slate-800">
                                <div className="h-full rounded-full" style={{ width: `${Math.max(value > 0 ? 4 : 0, value / maxIon(id) * 100)}%`, backgroundColor: ION_MAP[id].color.bar }} />
                              </div>
                              <span className="text-xs tabular-nums" style={{ color: ION_MAP[id].color.foreground }}>{value.toLocaleString(undefined, { maximumFractionDigits: 1 })}</span>
                            </div>
                          );
                        })}
                        <button
                          onClick={() => {
                            if (alreadyAdded) return;
                            const nw: LocalWater = {
                              id: newLocalWaterId(),
                              name: w.name || `Water #${w.id}`,
                              ions: w.ions,
                              metadata: w.metadata,
                              sourceId: w.id,
                            };
                            saveWaters([...localWaters, nw]);
                            const vals: Partial<Record<IonId, string>> = {};
                            for (const [k, v] of Object.entries(w.ions)) {
                              if (v > 0) vals[k as IonId] = String(v);
                            }
                           addMineralWater({
                             name: w.name || undefined,
                             ions: vals,
                             metadata: w.metadata ? metadataToStrings(w.metadata) : undefined,
                             sourceLocalId: String(w.id),
                           });
                          }}
                          disabled={alreadyAdded}
                          title={sameInMyWaters ? `Already in My waters as "${sameInMyWaters.water.name}"` : undefined}
                          className={`col-span-2 text-xs font-medium rounded-lg px-3 py-1.5 transition sm:col-span-1 ${
                            alreadyAdded
                              ? 'text-slate-500 bg-slate-700/30 cursor-default'
                              : 'text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30'
                          }`}
                        >
                          {sameInMyWaters ? 'In My waters' : alreadyAdded ? 'Added' : 'Add to my waters'}
                        </button>
                      </div>
                    );
                  })}
                    </div>
                  </div>
                  <p className="mt-3 text-[10px] text-slate-500">{communityVisibleWaters.length} public source profiles · click an ion header to sort</p>
                </>
              )}
              {!communityLoading && communityWaters.filter(w => w.shared === 'yes').length === 0 && communityWaters.length > 0 && (
                <p className="text-xs text-slate-500 italic text-center py-4">No publicly shared waters available.</p>
              )}
              {!communityLoading && communityWaters.filter(w => w.shared === 'yes').length > 0 && communityVisibleWaters.length === 0 && (
                <p className="text-xs text-slate-500 italic text-center py-4">No waters match that search.</p>
              )}
            </div>
          </div>
        </div>
      )}</>
  );
}
