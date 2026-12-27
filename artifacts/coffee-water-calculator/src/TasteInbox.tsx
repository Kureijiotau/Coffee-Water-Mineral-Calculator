import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, KeyRound, Lock, RefreshCw } from 'lucide-react';
import { INTENSITIES, SENSES, type TasteRecipe } from './tasteFeedback';
import { RecipeDetails, senseColor, senseTitle } from './TasteFeedbackDialog';

/** The owner's private tasting inbox at /inbox (docs/decisions/taste-feedback.md). */
const api = import.meta.env.VITE_API_URL ?? '';
const KEY_STORAGE = 'watermancer.inbox-key.v1';

type Submission = {
  id: string;
  submittedAt: string;
  name: string;
  method: string;
  grinder: string;
  roast: string;
  recipe: TasteRecipe;
  intensities: Record<string, number>;
  prediction: Record<string, unknown>;
  notes: string | null;
};

const readKey = () => { try { return localStorage.getItem(KEY_STORAGE) ?? ''; } catch { return ''; } };
const writeKey = (key: string) => { try { if (key) localStorage.setItem(KEY_STORAGE, key); else localStorage.removeItem(KEY_STORAGE); } catch { /* Storage is optional. */ } };

const button = 'inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-600/70 bg-slate-800/60 px-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-700/70 disabled:opacity-50';

function Card({ row }: { row: Submission }) {
  // Older entries can hold senses the form no longer asks for (aroma); show them after the current ones.
  const senses = [...SENSES, ...Object.keys(row.intensities).filter(sense => !(SENSES as readonly string[]).includes(sense))]
    .filter(sense => row.intensities[sense] !== undefined);
  return (
    <article className="rounded-2xl border border-slate-700/70 bg-slate-900/70 p-4 shadow-xl" data-testid="inbox-submission">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-base font-bold text-white">{row.name}</h2>
        <time className="text-xs text-slate-400" dateTime={row.submittedAt}>{new Date(row.submittedAt).toLocaleString()}</time>
      </div>
      <p className="mt-0.5 text-sm text-slate-300">{row.method} · {row.grinder} · {row.roast}</p>
      <table className="mt-3 w-full text-sm tabular-nums">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wider text-slate-400">
            <th className="pb-1 font-semibold">Sense</th><th className="pb-1 font-semibold">Tasted</th><th className="pb-1 text-right font-semibold">Cup</th>
          </tr>
        </thead>
        <tbody>
          {senses.map(sense => {
            const cup = row.prediction[sense];
            return (
              <tr key={sense} className="border-t border-slate-800">
                <td className="py-1.5 font-semibold" style={{ color: senseColor(sense) }}>{senseTitle(sense)}</td>
                <td className="py-1.5 text-slate-200">{INTENSITIES[row.intensities[sense]] ?? row.intensities[sense]}</td>
                <td className="py-1.5 text-right text-slate-400">{typeof cup === 'number' ? Math.round(cup * 100) + '%' : '–'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {row.notes && <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-950/40 p-3 text-sm text-slate-200">{row.notes}</p>}
      <RecipeDetails recipe={row.recipe} />
    </article>
  );
}

export default function TasteInbox() {
  const [key, setKey] = useState(readKey);
  const [draft, setDraft] = useState('');
  const [rows, setRows] = useState<Submission[] | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const lock = () => { writeKey(''); setKey(''); setRows(null); };

  const load = async (current: string) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(api + '/api/taste-feedback', { headers: { Authorization: 'Bearer ' + current }, cache: 'no-store' });
      const body = await response.json().catch(() => ({})) as { submissions?: Submission[]; error?: string };
      if (!response.ok || !body.submissions) {
        if (response.status === 401) lock();
        setError(body.error ?? 'Couldn’t load submissions.');
        return;
      }
      setRows(body.submissions);
    } catch {
      setError('Couldn’t reach the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (key) void load(key); }, [key]);

  const open = (event: FormEvent) => {
    event.preventDefault();
    const value = draft.trim();
    if (!value) return;
    writeKey(value);
    setDraft('');
    setKey(value);
  };

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-6 text-slate-100">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <a href={import.meta.env.BASE_URL} className={button}><ArrowLeft className="h-4 w-4" aria-hidden />Watermancer</a>
        <h1 className="mr-auto text-xl font-bold">Tasting inbox{rows && <span className="ml-2 text-sm font-normal text-slate-400">{rows.length}</span>}</h1>
        {key && <>
          <button type="button" className={button} onClick={() => void load(key)} disabled={loading}><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />Refresh</button>
          <button type="button" className={button} onClick={lock}><Lock className="h-4 w-4" aria-hidden />Lock</button>
        </>}
      </div>
      {!key && (
        <form onSubmit={open} className="flex flex-wrap items-end gap-2 rounded-2xl border border-slate-700/70 bg-slate-900/70 p-4">
          <label className="min-w-0 flex-1 text-sm font-semibold text-slate-200">Inbox key
            <input type="password" autoComplete="current-password" value={draft} onChange={event => setDraft(event.target.value)}
              className="mt-1 block min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950/60 px-3 text-base text-white outline-none focus:border-cyan-300" />
          </label>
          <button className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-200"><KeyRound className="h-4 w-4" aria-hidden />Open</button>
        </form>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
      {rows && rows.length === 0 && <p className="text-sm text-slate-400">No submissions yet.</p>}
      <div className="grid gap-3">{rows?.map(row => <Card key={row.id} row={row} />)}</div>
    </main>
  );
}
