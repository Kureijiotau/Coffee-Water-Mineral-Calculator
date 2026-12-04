import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { Check, ChevronDown, ImageDown, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { HelpTip } from './HelpTip';
import { ACCOUNT_SYNC_REMOTE_CHANGE_EVENT } from './accountSyncStorage';
import { saveCoffeeGradeLabel } from './coffeeGradeLabel';
import {
  BREW_METHODS,
  COFFEE_TEXT_LIMIT,
  CVA_DEFECTS,
  CVA_FLAVOR_TAGS,
  CVA_QUALITY_WORDS,
  CVA_SECTIONS,
  NOTES_LIMIT,
  createCoffeeGrade,
  createCoffeeGradeDeletionMarker,
  createStartingScores,
  cvaScore,
  flavorTagLabel,
  loadCoffeeGradeCollection,
  loadCoffeeGradeLastChoices,
  saveCoffeeGradeCollection,
  saveCoffeeGradeLastChoices,
  sortCoffeeGradesByName,
  sortCoffeeGradesNewestFirst,
  sortCoffeeWaterOptionsByName,
  updateCoffeeGrade,
  type CoffeeGrade,
  type CoffeeGradeCollection,
  type CoffeeGradeStorageError,
  type CoffeeWaterOption,
  type CvaDefectId,
  type CvaScores,
  type CvaSectionId,
} from './coffeeGrading';

interface CoffeeGradingTabProps {
  waterOptions: CoffeeWaterOption[];
}

/** The card's boxes: each pairs two sections, in form order. */
const SECTION_PAIRS: [CvaSectionId, CvaSectionId][] = [
  ['fragrance', 'aroma'],
  ['flavor', 'aftertaste'],
  ['acidity', 'sweetness'],
  ['mouthfeel', 'overall'],
];

const SECTION_LABELS = new Map<CvaSectionId, string>(CVA_SECTIONS.map(section => [section.id, section.label]));
const SECTION_HINTS = new Map<CvaSectionId, string>(CVA_SECTIONS.map(section => [section.id, section.hint]));

const SECTION_HUES: Record<CvaSectionId, number> = {
  fragrance: 278,
  aroma: 300,
  flavor: 16,
  aftertaste: 32,
  acidity: 48,
  sweetness: 334,
  mouthfeel: 212,
  overall: 172,
};

function sectionColor(id: CvaSectionId, value: number): string {
  const position = Math.max(0, Math.min(1, (value - 1) / 8));
  return `hsl(${SECTION_HUES[id]} ${Math.round(22 + position * 68)}% ${Math.round(72 - position * 13)}%)`;
}

// Red at the floor, amber at a neutral 79, then green, cyan and violet towards 100.
const SCORE_HUE_STOPS: [number, number][] = [[54, 0], [79, 42], [85, 150], [90, 190], [100, 280]];

function scoreColor(score: number): string {
  const upper = SCORE_HUE_STOPS.findIndex(([at]) => score <= at);
  if (upper <= 0) return `hsl(${SCORE_HUE_STOPS[Math.max(upper, 0)][1]} 85% 64%)`;
  const [fromScore, fromHue] = SCORE_HUE_STOPS[upper - 1];
  const [toScore, toHue] = SCORE_HUE_STOPS[upper];
  const hue = fromHue + ((score - fromScore) / (toScore - fromScore)) * (toHue - fromHue);
  return `hsl(${Math.round(hue)} 85% 64%)`;
}

const LOWEST_SCORE = 54;

function formatScore(score: number): string {
  return score.toFixed(2);
}

function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Haptics are a nicety; phones without them just stay quiet.
  }
}

function storageMessage(error: CoffeeGradeStorageError): string {
  switch (error) {
    case 'invalid-data':
      return 'Saved grades could not be read, so saving is off to keep them safe.';
    case 'unavailable':
      return 'This browser cannot store grades here.';
    case 'invalid-records':
      return 'This grade could not be saved. Your card is kept.';
    case 'changed-data':
      return 'Grades changed on another tab or device. Your card is kept; try saving again.';
    case 'write-failed':
      return 'The browser could not save this grade. Your card is kept.';
  }
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
}

interface CardState {
  name: string;
  brewMethod: string;
  scores: CvaScores;
  defect: CvaDefectId | undefined;
  flavorTags: string[];
  waterSourceId: string;
  notes: string;
}

function freshCard(): CardState {
  const last = loadCoffeeGradeLastChoices();
  return {
    name: '',
    brewMethod: last.brewMethod ?? '',
    scores: createStartingScores(),
    defect: undefined,
    flavorTags: [],
    waterSourceId: last.waterSourceId ?? '',
    notes: '',
  };
}

function cardFromRecord(record: CoffeeGrade): CardState {
  return {
    name: record.coffee.name ?? '',
    brewMethod: record.coffee.brewMethod ?? '',
    scores: { ...record.scores },
    defect: record.defect,
    flavorTags: [...record.flavorTags],
    waterSourceId: record.water?.sourceId ?? '',
    notes: record.notes ?? '',
  };
}

function ScoreRing({ score }: { score: number }) {
  const radius = 25;
  const circumference = 2 * Math.PI * radius;
  const filled = Math.max(0, Math.min(1, (score - LOWEST_SCORE) / (100 - LOWEST_SCORE)));
  const color = scoreColor(score);
  return (
    <div className="relative h-[4.5rem] w-[4.5rem] shrink-0" role="img" aria-label={`Score ${formatScore(score)}`}>
      <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="rgb(51 65 85 / 0.8)" strokeWidth="6" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - filled)}
          style={{ transition: 'stroke-dashoffset 180ms ease-out, stroke 180ms ease-out' }}
        />
      </svg>
      <span
        key={score}
        aria-hidden="true"
        data-testid="value-coffee-score"
        className="cva-score-pop absolute inset-0 flex items-baseline justify-center pt-[1.45rem] font-mono font-bold tabular-nums"
        style={{ color }}
      >
        <span className="text-xl leading-none">{Math.trunc(score)}</span>
        <span className="text-[0.7rem] leading-none">{formatScore(score).slice(-3)}</span>
      </span>
    </div>
  );
}

function ScoreBars({ scores }: { scores: CvaScores }) {
  const summary = CVA_SECTIONS.map(section => `${section.label} ${scores[section.id]}`).join(', ');
  return (
    <div role="img" aria-label={summary} title={summary} className="flex h-6 items-end gap-0.5">
      {CVA_SECTIONS.map(section => (
        <span key={section.id} className="flex h-full w-1.5 items-end rounded-sm bg-slate-700/60">
          <span
            className="w-full rounded-sm"
            style={{
              height: `${(scores[section.id] / 9) * 100}%`,
              background: sectionColor(section.id, scores[section.id]),
            }}
          />
        </span>
      ))}
    </div>
  );
}

// Slider and button tips come up almost at once. Chip tips wait about 6 seconds,
// so they stay out of the way while picking and only show when the pointer lingers.
const QUICK_TIP_DELAY_MS = 300;
const CHIP_TIP_DELAY_MS = 6000;

/**
 * A short hover explanation. Touch taps never open it; keyboard focus does.
 * Each tip has its own provider, so moving to the next chip waits the full delay again.
 * The tip closes as soon as the pointer leaves, so it never blocks the slider or chip beneath it.
 */
function HoverTip({ text, delay, testId, children }: { text: string; delay: number; testId: string; children: ReactElement }) {
  return (
    <TooltipProvider delayDuration={delay} disableHoverableContent>
      <Tooltip>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipContent
          side="top"
          data-testid={testId}
          className="cva-hover-tip z-[60] max-w-64 rounded-lg border border-cyan-200/25 bg-slate-950 px-3 py-2 text-xs font-normal leading-relaxed text-slate-100 shadow-xl"
        >
          {text}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

const chipBase = 'inline-flex min-h-10 items-center gap-1 rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300';
const chipOff = 'border-slate-600/70 bg-slate-800/60 text-slate-300 hover:border-cyan-300/45';
const chipOn = 'border-cyan-300/70 bg-cyan-300/15 text-cyan-100';
const fieldLabel = 'text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400';
const iconButton = 'inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-600/60 bg-slate-800/40 text-slate-300 transition-colors hover:border-cyan-300/40 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300';

export function CoffeeGradingTab({ waterOptions }: CoffeeGradingTabProps) {
  const [initialLoad] = useState(loadCoffeeGradeCollection);
  const expectedRef = useRef<CoffeeGradeCollection | null>(initialLoad.ok ? initialLoad.collection : null);
  const [records, setRecords] = useState<CoffeeGrade[]>(() => (
    initialLoad.ok ? sortCoffeeGradesNewestFirst(initialLoad.collection.records) : []
  ));
  const [card, setCard] = useState<CardState>(freshCard);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [lastTouched, setLastTouched] = useState<CvaSectionId | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const [justSavedId, setJustSavedId] = useState<string | null>(null);
  const [historySort, setHistorySort] = useState<'newest' | 'name'>('newest');
  const [labelBusyId, setLabelBusyId] = useState<string | null>(null);
  const formTop = useRef<HTMLDivElement>(null);

  const editingRecord = editingId ? records.find(record => record.id === editingId) : undefined;
  const shownRecords = historySort === 'name' ? sortCoffeeGradesByName(records) : records;
  const score = cvaScore(card.scores, card.defect);

  useEffect(() => {
    const refresh = () => {
      const latest = loadCoffeeGradeCollection();
      if (!latest.ok) return;
      expectedRef.current = latest.collection;
      setRecords(sortCoffeeGradesNewestFirst(latest.collection.records));
    };
    window.addEventListener('storage', refresh);
    window.addEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, refresh);
    };
  }, []);

  useEffect(() => {
    if (feedback?.kind !== 'success') return;
    const timer = window.setTimeout(() => setFeedback(null), 3000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!justSavedId) return;
    const timer = window.setTimeout(() => setJustSavedId(null), 2500);
    return () => window.clearTimeout(timer);
  }, [justSavedId]);

  const waterChoices = useMemo(() => {
    const water = editingRecord?.water;
    const choices = water && !waterOptions.some(option => option.sourceId === water.sourceId)
      ? [...waterOptions, {
        sourceId: water.sourceId,
        name: `${water.name} (no longer available)`,
        group: water.sourceId.startsWith('alchemist:') ? 'Alchemist' as const : 'Watermancer' as const,
      }]
      : waterOptions;
    return sortCoffeeWaterOptionsByName(choices);
  }, [editingRecord, waterOptions]);

  const pastNames = useMemo(() => [...new Set(
    records.flatMap(record => record.coffee.name ? [record.coffee.name] : []),
  )], [records]);

  function update(change: Partial<CardState> | ((current: CardState) => Partial<CardState>)) {
    setCard(current => ({ ...current, ...(typeof change === 'function' ? change(current) : change) }));
    if (feedback?.kind === 'error') setFeedback(null);
  }

  function setSectionScore(id: CvaSectionId, value: number) {
    if (card.scores[id] !== value) buzz(6);
    setLastTouched(id);
    update(current => ({ scores: { ...current.scores, [id]: value } }));
  }

  function toggleTag(id: string, children?: readonly { id: string }[]) {
    const childIds = new Set(children?.map(child => child.id));
    update(current => ({
      flavorTags: current.flavorTags.includes(id)
        ? current.flavorTags.filter(tag => tag !== id && !childIds.has(tag))
        : [...current.flavorTags, id],
    }));
  }

  function startNew() {
    setEditingId(null);
    setCard(freshCard());
    setLastTouched(null);
    setFeedback(null);
  }

  function openRecord(record: CoffeeGrade) {
    setEditingId(record.id);
    setCard(cardFromRecord(record));
    setLastTouched(null);
    setFeedback(null);
    formTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function save() {
    const expected = expectedRef.current;
    if (!initialLoad.ok || !expected) {
      setFeedback({ kind: 'error', text: storageMessage(initialLoad.ok ? 'unavailable' : initialLoad.error) });
      return;
    }
    const previous = editingId ? expected.records.find(record => record.id === editingId) : undefined;
    if (editingId && !previous) {
      setFeedback({ kind: 'error', text: 'This grade was deleted elsewhere. Save it as a new one?' });
      setEditingId(null);
      return;
    }
    const waterOption = waterChoices.find(option => option.sourceId === card.waterSourceId);
    const water = waterOption
      ? {
        sourceId: waterOption.sourceId,
        name: previous?.water?.sourceId === waterOption.sourceId ? previous.water.name : waterOption.name,
      }
      : undefined;
    const draft = {
      coffee: { name: card.name, brewMethod: card.brewMethod },
      scores: card.scores,
      defect: card.defect,
      flavorTags: card.flavorTags,
      water,
      notes: card.notes,
    };
    const record = previous ? updateCoffeeGrade(previous, draft) : createCoffeeGrade(draft);
    const nextCollection: CoffeeGradeCollection = {
      ...expected,
      records: previous
        ? expected.records.map(item => item.id === record.id ? record : item)
        : [...expected.records, record],
    };
    const result = saveCoffeeGradeCollection(nextCollection, expected);
    if (!result.ok) {
      setFeedback({ kind: 'error', text: storageMessage(result.error) });
      return;
    }
    expectedRef.current = nextCollection;
    setRecords(sortCoffeeGradesNewestFirst(nextCollection.records));
    saveCoffeeGradeLastChoices({
      ...(card.waterSourceId ? { waterSourceId: card.waterSourceId } : {}),
      ...(card.brewMethod ? { brewMethod: card.brewMethod } : {}),
    });
    buzz([12, 40, 12]);
    setJustSavedId(record.id);
    setEditingId(null);
    setCard(freshCard());
    setLastTouched(null);
    setFeedback({ kind: 'success', text: `${previous ? 'Updated' : 'Saved'} · ${formatScore(cvaScore(record.scores, record.defect))}` });
  }

  async function saveLabel(record: CoffeeGrade) {
    setLabelBusyId(record.id);
    try {
      const result = await saveCoffeeGradeLabel(record);
      if (result !== 'cancelled') setFeedback({ kind: 'success', text: result === 'shared' ? 'Image shared' : 'Image saved' });
    } catch {
      setFeedback({ kind: 'error', text: 'The image could not be made. Try again.' });
    } finally {
      setLabelBusyId(null);
    }
  }

  function deleteRecord(record: CoffeeGrade) {
    const expected = expectedRef.current;
    if (!initialLoad.ok || !expected) {
      setFeedback({ kind: 'error', text: storageMessage(initialLoad.ok ? 'unavailable' : initialLoad.error) });
      return;
    }
    const prior = expected.deletions.find(item => item.id === record.id);
    const nextCollection: CoffeeGradeCollection = {
      records: expected.records.filter(item => item.id !== record.id),
      deletions: [
        ...expected.deletions.filter(item => item.id !== record.id),
        createCoffeeGradeDeletionMarker(record, new Date(), prior),
      ],
    };
    const result = saveCoffeeGradeCollection(nextCollection, expected);
    if (!result.ok) {
      setFeedback({ kind: 'error', text: storageMessage(result.error) });
      return;
    }
    expectedRef.current = nextCollection;
    setRecords(sortCoffeeGradesNewestFirst(nextCollection.records));
    if (editingId === record.id) startNew();
    setFeedback({ kind: 'success', text: 'Deleted' });
  }

  const touchedCaption = lastTouched
    ? `${SECTION_LABELS.get(lastTouched)} · ${CVA_QUALITY_WORDS[card.scores[lastTouched] - 1]}`
    : null;

  return (
    <main
      id="coffee-grading-panel"
      role="tabpanel"
      aria-labelledby="coffee-grading-tab-button"
      tabIndex={-1}
      className="app-card rounded-2xl border border-cyan-300/20 bg-slate-800/70 text-slate-100 shadow-2xl shadow-slate-950/30"
      data-testid="coffee-grading-tab"
    >
      <div ref={formTop} className="scroll-mt-2">
        <form
          onSubmit={event => { event.preventDefault(); save(); }}
          data-testid="form-coffee-grade"
        >
          <div className="sticky top-0 z-20 flex items-center gap-3 rounded-t-2xl border-b border-cyan-300/15 bg-slate-900/95 px-3 py-2.5 backdrop-blur sm:px-5">
            <ScoreRing score={score} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-base font-semibold text-slate-50">
                  {editingId ? 'Editing grade' : 'Coffee grading'}
                </h2>
                <HelpTip
                  testId="help-coffee-grading"
                  label="About coffee grading"
                  align="left"
                  text="The SCA Coffee Value Assessment (CVA) cupping form. Rate your impression of each part's quality from 1 to 9: 1 extremely low, 5 neither high nor low, 9 extremely high. Score = 0.65625 × total + 52.75, rounded to 0.25: all 5s give 79, all 9s give 100. A defect takes off 4."
                />
              </div>
              <p
                data-testid="coffee-grade-caption"
                className="truncate text-xs text-slate-400"
                aria-live="polite"
              >
                {feedback?.kind === 'success'
                  ? <span className="font-semibold text-emerald-300">{feedback.text}</span>
                  : card.defect
                    ? <span className="text-rose-300">Defect −4</span>
                    : touchedCaption ?? 'Slide each part'}
              </p>
            </div>
            {editingId && (
              <button type="button" onClick={startNew} aria-label="Cancel editing" data-testid="button-cancel-grade-edit" className={iconButton}>
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="submit"
              data-testid="button-save-grade"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-cyan-200/65 bg-cyan-300 px-4 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
            >
              {editingId ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
              {editingId ? 'Update' : 'Save'}
            </button>
          </div>

          <div className="space-y-5 px-3 py-4 sm:px-5 sm:py-5">
            {(!initialLoad.ok || feedback?.kind === 'error') && (
              <div role="alert" data-testid="alert-coffee-grade" className="rounded-xl border border-amber-300/35 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
                {feedback?.kind === 'error' ? feedback.text : storageMessage(initialLoad.ok ? 'unavailable' : initialLoad.error)}
              </div>
            )}

            <div className="space-y-2.5">
              <input
                value={card.name}
                onChange={event => update({ name: event.currentTarget.value })}
                maxLength={COFFEE_TEXT_LIMIT}
                list="coffee-grade-names"
                placeholder="Coffee"
                aria-label="Coffee name"
                data-testid="input-coffee-name"
                className="h-11 w-full rounded-lg border border-slate-600/60 bg-slate-950/45 px-3 text-sm text-slate-100 placeholder:text-slate-500 focus-visible:border-cyan-300/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
              />
              <datalist id="coffee-grade-names">
                {pastNames.map(name => <option key={name} value={name} />)}
              </datalist>
              <div role="group" aria-label="Brew method" className="flex flex-wrap gap-1.5">
                {BREW_METHODS.map(method => {
                  const selected = card.brewMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => update({ brewMethod: selected ? '' : method })}
                      data-testid={`button-brew-${method.toLowerCase()}`}
                      className={`${chipBase} ${selected ? chipOn : chipOff}`}
                    >
                      {method}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {SECTION_PAIRS.map(pair => (
                <div key={pair[0]} className="rounded-xl border border-slate-600/45 bg-slate-900/55 px-3 py-1.5">
                  {pair.map(id => {
                    const value = card.scores[id];
                    const color = sectionColor(id, value);
                    const label = SECTION_LABELS.get(id) ?? id;
                    const style = {
                      '--cva-progress': `${((value - 1) / 8) * 100}%`,
                      '--cva-muted': sectionColor(id, 1),
                      '--cva-active': color,
                    } as CSSProperties;
                    return (
                      <HoverTip key={id} text={SECTION_HINTS.get(id) ?? ''} delay={QUICK_TIP_DELAY_MS} testId={`tip-cva-${id}`}>
                        <div data-testid={`row-cva-${id}`} className="grid grid-cols-[5.5rem_minmax(0,1fr)_1.5rem] items-center gap-x-3">
                          <label htmlFor={`cva-${id}`} className="text-sm font-semibold text-slate-200">{label}</label>
                          <input
                            id={`cva-${id}`}
                            type="range"
                            min={1}
                            max={9}
                            step={1}
                            value={value}
                            onChange={event => setSectionScore(id, Number(event.currentTarget.value))}
                            aria-valuetext={`${value}, ${CVA_QUALITY_WORDS[value - 1]}`}
                            data-testid={`input-cva-${id}`}
                            className="cva-range h-10 w-full cursor-pointer"
                            style={style}
                          />
                          <output
                            htmlFor={`cva-${id}`}
                            data-testid={`value-cva-${id}`}
                            className="text-right font-mono text-lg font-bold tabular-nums"
                            style={{ color }}
                          >
                            {value}
                          </output>
                        </div>
                      </HoverTip>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className={fieldLabel} id="coffee-defect-label">Defect</div>
              <div role="group" aria-labelledby="coffee-defect-label" className="flex flex-wrap gap-1.5">
                {[{ id: undefined, label: 'None', hint: 'No defect in the cup.' }, ...CVA_DEFECTS].map(defect => {
                  const selected = card.defect === defect.id;
                  return (
                    <HoverTip key={defect.label} text={defect.hint} delay={CHIP_TIP_DELAY_MS} testId={`tip-defect-${defect.id ?? 'none'}`}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => update({ defect: defect.id })}
                        data-testid={`button-defect-${defect.id ?? 'none'}`}
                        className={`${chipBase} ${selected
                          ? defect.id ? 'border-rose-300/70 bg-rose-400/15 text-rose-100' : chipOn
                          : chipOff}`}
                      >
                        {defect.label}
                      </button>
                    </HoverTip>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className={fieldLabel} id="coffee-flavor-label">Flavors</div>
              <div role="group" aria-labelledby="coffee-flavor-label" className="flex flex-wrap gap-1.5">
                {CVA_FLAVOR_TAGS.flatMap(tag => {
                  const selected = card.flavorTags.includes(tag.id);
                  const chips = [
                    <HoverTip key={tag.id} text={tag.hint} delay={CHIP_TIP_DELAY_MS} testId={`tip-flavor-${tag.id}`}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        aria-expanded={tag.children ? selected : undefined}
                        onClick={() => toggleTag(tag.id, tag.children)}
                        data-testid={`button-flavor-${tag.id}`}
                        className={`${chipBase} ${selected ? chipOn : chipOff}`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        {tag.label}
                        {tag.children && !selected && <ChevronDown className="h-3 w-3 text-slate-500" aria-hidden="true" />}
                      </button>
                    </HoverTip>,
                  ];
                  if (selected && tag.children) {
                    chips.push(...tag.children.map(child => {
                      const childSelected = card.flavorTags.includes(child.id);
                      return (
                        <HoverTip key={child.id} text={child.hint} delay={CHIP_TIP_DELAY_MS} testId={`tip-flavor-${child.id}`}>
                          <button
                            type="button"
                            aria-pressed={childSelected}
                            onClick={() => toggleTag(child.id)}
                            data-testid={`button-flavor-${child.id}`}
                            className={`${chipBase} border-dashed ${childSelected ? chipOn : chipOff}`}
                          >
                            {childSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                            {child.label}
                          </button>
                        </HoverTip>
                      );
                    }));
                  }
                  return chips;
                })}
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className={fieldLabel}>Water</span>
              <select
                value={card.waterSourceId}
                onChange={event => update({ waterSourceId: event.currentTarget.value })}
                data-testid="select-coffee-water"
                className="h-11 w-full appearance-auto rounded-lg border border-slate-600/60 bg-slate-950/45 px-3 text-sm text-slate-100 focus-visible:border-cyan-300/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60 sm:max-w-md"
              >
                <option value="">Not noted</option>
                {(['Alchemist', 'Watermancer'] as const).map(group => {
                  const options = waterChoices.filter(option => option.group === group);
                  return options.length ? (
                    <optgroup key={group} label={group}>
                      {options.map(option => <option key={option.sourceId} value={option.sourceId}>{option.name}</option>)}
                    </optgroup>
                  ) : null;
                })}
              </select>
            </label>

            <details className="group rounded-xl border border-slate-600/45 bg-slate-900/35" open={card.notes !== '' || undefined}>
              <summary
                data-testid="toggle-coffee-notes"
                className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3 text-sm font-semibold text-slate-200 marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300 [&::-webkit-details-marker]:hidden"
              >
                Notes
                <ChevronDown className="h-4 w-4 shrink-0 text-cyan-300 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="border-t border-slate-600/35 p-3">
                <textarea
                  value={card.notes}
                  onChange={event => update({ notes: event.currentTarget.value })}
                  maxLength={NOTES_LIMIT}
                  rows={3}
                  aria-label="Notes"
                  data-testid="input-coffee-notes"
                  className="min-h-20 w-full resize-y rounded-lg border border-slate-600/60 bg-slate-950/45 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus-visible:border-cyan-300/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
                />
              </div>
            </details>
          </div>
        </form>
      </div>

      <section aria-labelledby="coffee-grade-history-heading" className="rounded-b-2xl border-t border-cyan-300/15 bg-slate-950/25 px-3 py-5 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <h3 id="coffee-grade-history-heading" className="flex items-center gap-2 text-base font-semibold text-slate-100">
            Graded cups
            <span data-testid="count-coffee-grades" className="rounded-full border border-slate-600/50 px-2.5 py-0.5 font-mono text-xs font-normal text-slate-400">
              {records.length}
            </span>
          </h3>
          {records.length > 1 && (
            <div role="group" aria-label="Sort graded cups" className="flex gap-1">
              {([['newest', 'Newest'], ['name', 'A–Z']] as const).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={historySort === mode}
                  onClick={() => setHistorySort(mode)}
                  data-testid={`button-grade-sort-${mode}`}
                  className={`${chipBase} min-h-9 px-3 ${historySort === mode ? chipOn : chipOff}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        {records.length === 0 ? (
          <p data-testid="empty-coffee-grades" className="mt-3 text-sm text-slate-400">None yet.</p>
        ) : (
          <ul className="mt-3 grid grid-cols-1 gap-2">
            {shownRecords.map(record => {
              const recordScore = cvaScore(record.scores, record.defect);
              const color = scoreColor(recordScore);
              const name = record.coffee.name ?? 'Unnamed coffee';
              const details = [formatDate(record.createdAt), record.coffee.brewMethod, record.water?.name].filter(Boolean).join(' · ');
              return (
                <li
                  key={record.id}
                  data-testid={`card-coffee-grade-${record.id}`}
                  className={`flex min-w-0 items-start gap-3 rounded-xl border bg-slate-900/60 p-3 transition-shadow ${editingId === record.id ? 'border-cyan-300/65' : 'border-slate-600/45'} ${justSavedId === record.id ? 'ring-2 ring-emerald-300/60' : ''}`}
                >
                  <div className="flex w-16 shrink-0 flex-col items-center gap-1.5">
                    <div
                      data-testid={`score-coffee-grade-${record.id}`}
                      className="flex h-12 w-16 items-center justify-center rounded-lg border bg-slate-950/40 font-mono text-base font-bold tabular-nums"
                      style={{ color, borderColor: color }}
                    >
                      {formatScore(recordScore)}
                    </div>
                    <ScoreBars scores={record.scores} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div>
                      <p data-testid={`name-coffee-grade-${record.id}`} className="truncate text-sm font-semibold text-slate-100">{name}</p>
                      <p className="line-clamp-2 text-xs text-slate-400">{details}</p>
                    </div>
                    {(record.defect || record.flavorTags.length > 0) && (
                      <div data-testid={`tags-coffee-grade-${record.id}`} className="flex flex-wrap gap-1">
                        {record.defect && (
                          <span className="rounded-full border border-rose-300/50 bg-rose-400/10 px-2 py-0.5 text-[11px] text-rose-200">
                            {CVA_DEFECTS.find(defect => defect.id === record.defect)?.label} −4
                          </span>
                        )}
                        {record.flavorTags.map(tag => (
                          <span key={tag} className="rounded-full border border-slate-600/60 bg-slate-800/65 px-2 py-0.5 text-[11px] text-slate-300">
                            {flavorTagLabel(tag)}
                          </span>
                        ))}
                      </div>
                    )}
                    {record.notes && (
                      <p data-testid={`notes-coffee-grade-${record.id}`} className="line-clamp-2 whitespace-pre-wrap text-xs text-slate-300">{record.notes}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => openRecord(record)}
                      aria-label={`Edit ${name}`}
                      data-testid={`button-edit-coffee-grade-${record.id}`}
                      className={iconButton}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <HoverTip text="Save as an image" delay={QUICK_TIP_DELAY_MS} testId={`tip-image-coffee-grade-${record.id}`}>
                      <button
                        type="button"
                        onClick={() => void saveLabel(record)}
                        disabled={labelBusyId === record.id}
                        aria-label={`Save ${name} as an image`}
                        data-testid={`button-image-coffee-grade-${record.id}`}
                        className={`${iconButton} disabled:cursor-wait disabled:opacity-50`}
                      >
                        <ImageDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </HoverTip>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button
                          type="button"
                          aria-label={`Delete ${name}`}
                          data-testid={`button-delete-coffee-grade-${record.id}`}
                          className={`${iconButton} hover:border-rose-300/45 hover:text-rose-200`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="w-[calc(100%-2rem)] rounded-xl border-slate-600 bg-slate-900 text-slate-100">
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this grade?</AlertDialogTitle>
                          <AlertDialogDescription className="text-slate-300">
                            {name}, {formatScore(recordScore)}. This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="min-h-11 border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700">Keep</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteRecord(record)}
                            data-testid={`button-confirm-delete-coffee-grade-${record.id}`}
                            className="min-h-11 bg-rose-700 text-white hover:bg-rose-600"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
