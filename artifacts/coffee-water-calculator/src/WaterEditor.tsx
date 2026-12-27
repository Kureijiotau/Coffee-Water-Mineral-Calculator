import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, EyeOff, KeyRound, Lock, Pencil, Plus, RefreshCw, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { ION_MAP } from '@/waterData';
import { ionColor } from './ChemColor';

/** The owner's mineral water editor at /waters (docs/decisions/water-editor.md). Uses the inbox key. */
const api = import.meta.env.VITE_API_URL ?? '';
const KEY_STORAGE = 'watermancer.inbox-key.v1';
const MAIN_IONS = ['calcium', 'magnesium', 'sodium', 'potassium', 'bicarbonate', 'sulfate', 'chloride'] as const;

export type EditorWater = {
  key: string;
  source: 'database' | 'built-in';
  id: number | null;
  name: string;
  ions: Record<string, number>;
  metadata?: Record<string, number | undefined>;
  status: 'live' | 'hidden' | 'not-shared';
  createdAt: string;
};

type Draft = { name: string; ions: Record<string, string>; shared: boolean };

const readKey = () => { try { return localStorage.getItem(KEY_STORAGE) ?? ''; } catch { return ''; } };
const writeKey = (key: string) => { try { if (key) localStorage.setItem(KEY_STORAGE, key); else localStorage.removeItem(KEY_STORAGE); } catch { /* Storage is optional. */ } };

const button = 'inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-600/70 bg-slate-800/60 px-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-700/70 disabled:opacity-50';
const smallButton = 'inline-flex min-h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition disabled:opacity-50';

const ionLabel = (ionId: string) => ION_MAP[ionId as keyof typeof ION_MAP]?.formula ?? ionId;
const ionIdsOf = (ions: Record<string, unknown>) => [...MAIN_IONS, ...Object.keys(ions).filter(id => !(MAIN_IONS as readonly string[]).includes(id))];
const formatPpm = (value: number) => (Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100));

function draftFrom(water: EditorWater | null): Draft {
  if (!water) return { name: '', ions: {}, shared: true };
  return {
    name: water.name,
    ions: Object.fromEntries(Object.entries(water.ions).map(([id, value]) => [id, formatPpm(value)])),
    shared: water.status !== 'not-shared',
  };
}

/** Empty fields are left out; returns null when a field isn't a number or nothing is filled in. */
function ionsFrom(draft: Draft): Record<string, number> | null {
  const ions: Record<string, number> = {};
  for (const [id, raw] of Object.entries(draft.ions)) {
    const text = raw.trim().replace(',', '.');
    if (!text) continue;
    const value = Number(text);
    if (!Number.isFinite(value) || value < 0 || value > 100_000) return null;
    ions[id] = value;
  }
  return Object.keys(ions).length > 0 ? ions : null;
}

function EditorForm({ water, busy, onCancel, onSave }: {
  water: EditorWater | null;
  busy: boolean;
  onCancel: () => void;
  onSave: (draft: Draft) => void;
}) {
  const [draft, setDraft] = useState(() => draftFrom(water));
  const ionIds = ionIdsOf(draft.ions);
  const valid = draft.name.trim().length > 0 && ionsFrom(draft) !== null;
  return (
    <form
      data-testid="water-editor-form"
      onSubmit={event => { event.preventDefault(); if (valid) onSave(draft); }}
      onKeyDown={event => { if (event.key === 'Escape') onCancel(); }}
      className="rounded-2xl border border-cyan-400/40 bg-slate-900/90 p-4 shadow-xl"
    >
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Name
        <input
          autoFocus
          value={draft.name}
          onChange={event => setDraft(current => ({ ...current, name: event.target.value }))}
          maxLength={160}
          aria-label="Water name"
          className="mt-1 block min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950/60 px-3 text-base font-semibold normal-case tracking-normal text-white outline-none focus:border-cyan-300"
        />
      </label>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ionIds.map(ionId => (
          <label key={ionId} className="rounded-xl border border-slate-700/70 bg-slate-950/40 px-3 py-2 text-xs font-semibold" style={{ color: ionColor(ionId) }}>
            {ionLabel(ionId)}
            <span className="mt-1 flex items-baseline gap-1">
              <input
                inputMode="decimal"
                value={draft.ions[ionId] ?? ''}
                onChange={event => setDraft(current => ({ ...current, ions: { ...current.ions, [ionId]: event.target.value } }))}
                placeholder="–"
                aria-label={`${ionLabel(ionId)} in mg/L`}
                className="min-w-0 flex-1 bg-transparent text-base font-semibold tabular-nums text-white outline-none placeholder:text-slate-600"
              />
              <span className="text-[10px] font-normal text-slate-500">mg/L</span>
            </span>
          </label>
        ))}
      </div>
      {water?.source !== 'built-in' && (
        <label className="mt-3 inline-flex items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" checked={draft.shared} onChange={event => setDraft(current => ({ ...current, shared: event.target.checked }))} className="h-4 w-4 accent-cyan-300" />
          In the catalog
        </label>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="submit" disabled={!valid || busy} data-testid="water-editor-save"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950 transition hover:bg-cyan-200 disabled:opacity-40">
          Save
        </button>
        <button type="button" onClick={onCancel} className={button}><X className="h-4 w-4" aria-hidden />Cancel</button>
      </div>
    </form>
  );
}

function WaterRow({ water, busy, onEdit, onAction }: {
  water: EditorWater;
  busy: boolean;
  onEdit: () => void;
  onAction: (action: 'delete' | 'hide' | 'restore') => void;
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  useEffect(() => {
    if (!confirmingDelete) return;
    const timer = window.setTimeout(() => setConfirmingDelete(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmingDelete]);
  const muted = water.status !== 'live';
  return (
    <article data-testid="water-editor-row" data-water-key={water.key}
      className={`rounded-2xl border border-slate-700/70 bg-slate-900/70 p-3 shadow-lg ${muted ? 'opacity-60' : ''}`}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto min-w-0 truncate text-sm font-bold text-white">{water.name || 'Untitled'}</h2>
        {water.source === 'built-in' && <span className="rounded-full border border-slate-600 px-2 py-px text-[10px] font-semibold uppercase tracking-wider text-slate-400">Built-in</span>}
        {water.status === 'hidden' && <span className="rounded-full border border-amber-300/40 px-2 py-px text-[10px] font-semibold uppercase tracking-wider text-amber-200">Hidden</span>}
        {water.status === 'not-shared' && <span className="rounded-full border border-slate-600 px-2 py-px text-[10px] font-semibold uppercase tracking-wider text-slate-400">Not in catalog</span>}
        {water.status !== 'hidden' && (
          <button type="button" onClick={onEdit} disabled={busy} aria-label={`Edit ${water.name}`}
            className={`${smallButton} border-slate-600 text-slate-200 hover:border-cyan-300/60 hover:text-cyan-100`}>
            <Pencil className="h-3.5 w-3.5" aria-hidden />Edit
          </button>
        )}
        {water.source === 'database' && (
          <button type="button" disabled={busy} aria-label={confirmingDelete ? `Confirm deleting ${water.name}` : `Delete ${water.name}`}
            onClick={() => { if (confirmingDelete) onAction('delete'); else setConfirmingDelete(true); }}
            className={`${smallButton} ${confirmingDelete ? 'border-rose-400 bg-rose-500/20 text-rose-100' : 'border-slate-600 text-slate-400 hover:border-rose-400/60 hover:text-rose-200'}`}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden />{confirmingDelete ? 'Confirm' : 'Delete'}
          </button>
        )}
        {water.source === 'built-in' && water.status === 'live' && (
          <button type="button" onClick={() => onAction('hide')} disabled={busy} aria-label={`Hide ${water.name}`}
            className={`${smallButton} border-slate-600 text-slate-400 hover:border-amber-300/60 hover:text-amber-100`}>
            <EyeOff className="h-3.5 w-3.5" aria-hidden />Hide
          </button>
        )}
        {water.status === 'hidden' && (
          <button type="button" onClick={() => onAction('restore')} disabled={busy} aria-label={`Restore ${water.name}`}
            className={`${smallButton} border-amber-300/50 text-amber-100 hover:bg-amber-400/10`}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />Restore
          </button>
        )}
      </div>
      <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs tabular-nums">
        {ionIdsOf(water.ions).filter(id => water.ions[id] !== undefined).map(ionId => (
          <span key={ionId}><span className="font-semibold" style={{ color: ionColor(ionId) }}>{ionLabel(ionId)}</span> <span className="text-slate-300">{formatPpm(water.ions[ionId])}</span></span>
        ))}
        {water.metadata?.tds !== undefined && <span className="text-slate-500">TDS {water.metadata.tds}</span>}
      </p>
    </article>
  );
}

export default function WaterEditor() {
  const [key, setKey] = useState(readKey);
  const [keyDraft, setKeyDraft] = useState('');
  const [waters, setWaters] = useState<EditorWater[] | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  // 'new' for the add form, a water's key while editing it.
  const [editing, setEditing] = useState<string | null>(null);

  const lock = () => { writeKey(''); setKey(''); setWaters(null); setEditing(null); };

  const request = async (path: string, init: RequestInit = {}) => {
    const response = await fetch(api + path, {
      ...init,
      cache: 'no-store',
      headers: { Authorization: 'Bearer ' + key, ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
    });
    const body = await response.json().catch(() => ({})) as { error?: string; waters?: EditorWater[] };
    if (response.status === 401) lock();
    if (!response.ok) throw new Error(body.error ?? 'Something went wrong.');
    return body;
  };

  const load = async (current = key) => {
    if (!current) return;
    setLoading(true);
    setError('');
    try {
      const response = await fetch(api + '/api/waters-admin', { headers: { Authorization: 'Bearer ' + current }, cache: 'no-store' });
      const body = await response.json().catch(() => ({})) as { waters?: EditorWater[]; error?: string };
      if (!response.ok || !body.waters) {
        if (response.status === 401) lock();
        setError(body.error ?? 'Couldn’t load the waters.');
        return;
      }
      setWaters(body.waters);
    } catch {
      setError('Couldn’t reach the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (key) void load(key); }, [key]);

  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await work();
      setEditing(null);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const save = (water: EditorWater | null, draft: Draft) => {
    const ions = ionsFrom(draft);
    if (!ions) return;
    const name = draft.name.trim();
    void run(() => {
      if (water?.source === 'database' && water.id !== null) {
        return request(`/api/waters-admin/${water.id}`, { method: 'PUT', body: JSON.stringify({ name, ions, shared: draft.shared ? 'yes' : 'no' }) });
      }
      // A built-in water can't change in place: the edited copy is saved and the original hidden.
      return request('/api/waters-admin', { method: 'POST', body: JSON.stringify({ name, ions, ...(water ? { replaces: water.name } : {}) }) });
    });
  };

  const act = (water: EditorWater, action: 'delete' | 'hide' | 'restore') => {
    void run(() => {
      if (action === 'hide') return request('/api/waters-admin/hide', { method: 'POST', body: JSON.stringify({ name: water.name }) });
      if (water.id === null) return Promise.resolve();
      return request(`/api/waters-admin/${water.id}`, { method: 'DELETE' });
    });
  };

  const shown = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return (waters ?? []).filter(water => !needle || water.name.toLocaleLowerCase().includes(needle));
  }, [query, waters]);
  const liveCount = waters?.filter(water => water.status === 'live').length ?? 0;

  const openKey = (event: FormEvent) => {
    event.preventDefault();
    const value = keyDraft.trim();
    if (!value) return;
    writeKey(value);
    setKeyDraft('');
    setKey(value);
  };

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-6 text-slate-100">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <a href={import.meta.env.BASE_URL} className={button}><ArrowLeft className="h-4 w-4" aria-hidden />Watermancer</a>
        <h1 className="mr-auto text-xl font-bold">Mineral waters{waters && <span className="ml-2 text-sm font-normal text-slate-400" data-testid="water-editor-count">{liveCount}</span>}</h1>
        {key && <>
          <button type="button" className={button} onClick={() => setEditing('new')} disabled={!waters || busy} data-testid="water-editor-add"><Plus className="h-4 w-4" aria-hidden />Add</button>
          <button type="button" className={button} onClick={() => void load()} disabled={loading} aria-label="Refresh"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden /></button>
          <button type="button" className={button} onClick={lock} aria-label="Lock"><Lock className="h-4 w-4" aria-hidden /></button>
        </>}
      </div>
      {!key && (
        <form onSubmit={openKey} className="flex flex-wrap items-end gap-2 rounded-2xl border border-slate-700/70 bg-slate-900/70 p-4">
          <label className="min-w-0 flex-1 text-sm font-semibold text-slate-200">Inbox key
            <input type="password" autoComplete="current-password" value={keyDraft} onChange={event => setKeyDraft(event.target.value)}
              className="mt-1 block min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950/60 px-3 text-base text-white outline-none focus:border-cyan-300" />
          </label>
          <button className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-200"><KeyRound className="h-4 w-4" aria-hidden />Open</button>
        </form>
      )}
      {error && <p role="alert" className="mb-3 text-sm text-rose-300">{error}</p>}
      {waters && (
        <>
          <label className="mb-3 flex min-h-11 items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-900/60 px-3 focus-within:border-cyan-300/70">
            <Search className="h-4 w-4 text-slate-500" aria-hidden />
            <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search" aria-label="Search waters"
              className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500" />
          </label>
          <div className="grid gap-2">
            {editing === 'new' && <EditorForm water={null} busy={busy} onCancel={() => setEditing(null)} onSave={draft => save(null, draft)} />}
            {shown.map(water => editing === water.key
              ? <EditorForm key={water.key} water={water} busy={busy} onCancel={() => setEditing(null)} onSave={draft => save(water, draft)} />
              : <WaterRow key={water.key} water={water} busy={busy} onEdit={() => setEditing(water.key)} onAction={action => act(water, action)} />)}
            {shown.length === 0 && <p className="text-sm text-slate-400">No waters match.</p>}
          </div>
          <p className="mt-4 text-xs text-slate-500">The app picks up changes within a minute.</p>
        </>
      )}
    </main>
  );
}
