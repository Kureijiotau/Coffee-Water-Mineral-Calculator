// The phone studio: one screen for crafting a recipe with salts and mineral water, with the water's readings
// always in view. It presents App's calculator (Alchemist mode) and calls App's handlers; see phoneModel.ts.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Bookmark, ChevronDown, CircleHelp, Droplets, FlaskConical, MoreHorizontal, ScrollText, X } from 'lucide-react';
import lotusMarkImage from '@assets/lotus-mark.webp';
import watermancerHeaderImage from '@assets/watermancer-header-256.webp';
import { SALTS } from '../waterData';
import type { MineralWaterEntry } from '../watermancerSolver';
import type { ConcentrateGoal } from '../concentrateWorkspaceState';
import { type PhoneStudioModel, LOTUS_READINGS_SLOT } from './phoneModel';
import { CompositionSheet, ReadingsBar, TasteSheet } from './PhoneReadings';
import { AddSaltSheet, SaltsSection, saltsInOrder } from './PhoneSalts';
import { AddWaterSheet, EditWaterSheet, WatersSection } from './PhoneWaters';
import { ConfirmSheet, MoreSheet, RecipeLibrarySheet, SaveSheet } from './PhoneRecipes';
import { SignatureAbout } from './PhoneSignature';
import { SignatureSigil } from '../SignatureSigil';
import { useBackToClose } from './ui';
import { ConcentrateGuidedTour } from '../ConcentrateGuidedTour.tsx';
import { getPhoneTourSteps, hasSeenPhoneTour, phoneTourTitle, rememberPhoneTour, type PhoneTourScreen } from './phoneTour';

type SheetName = 'library' | 'save' | 'more' | 'composition' | 'taste' | 'add-salt' | 'add-water' | 'reset';

const CONCENTRATE_GOALS: Array<{ id: ConcentrateGoal; label: string }> = [
  { id: 'diy', label: 'DIY' },
  { id: 'lotus', label: 'Lotus drops' },
  { id: 'apax', label: 'Peak Kitchen' },
];

export function PhoneApp({ model, concentrates, lotus, overlays }: {
  model: PhoneStudioModel;
  /** The full site's Concentrates tools, shown on the Concentrates screen. */
  concentrates?: ReactNode;
  /** The Lotus drops calculator, shown on the Lotus screen. */
  lotus?: ReactNode;
  overlays?: ReactNode;
}) {
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [editWaterId, setEditWaterId] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string[]>([]);
  const [highlightWater, setHighlightWater] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const close = () => setSheet(null);
  useBackToClose(model.recipeCardOpen, model.actions.closeRecipeCard);

  const { recipe, salts } = model;
  const activeSaltIds = useMemo(
    () => Object.entries(salts.targets).filter(([, value]) => value > 0).map(([id]) => id),
    [salts.targets],
  );
  const visibleIds = useMemo(() => saltsInOrder([...activeSaltIds, ...pinned]), [activeSaltIds, pinned]);
  const hasSalts = activeSaltIds.length > 0;

  // A picked recipe brings its own salts: forget salts that were only added to the last one. (Editing turns
  // the recipe into "custom", which keeps them.)
  useEffect(() => {
    if (recipe.pickerValue !== 'custom') setPinned([]);
  }, [recipe.pickerValue]);

  // While the keyboard is up for a number or a name, the bottom buttons step aside so they never cover it.
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const isField = (target: EventTarget | null) => target instanceof HTMLInputElement && target.type !== 'range' && target.type !== 'checkbox';
    const onFocusIn = (event: FocusEvent) => setTyping(isField(event.target));
    const onFocusOut = () => setTyping(false);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  // The browser bar and the overscroll edge take the studio's colour while it shows.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('phone-studio-active');
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const previous = meta?.content;
    if (meta) meta.content = '#020617';
    return () => {
      root.classList.remove('phone-studio-active');
      if (meta && previous) meta.content = previous;
    };
  }, []);

  // Things scrolled into view (tour steps, a new salt) land below the sticky header, not under it.
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const root = document.documentElement;
    const apply = () => {
      root.style.scrollPaddingTop = `${Math.ceil(header.getBoundingClientRect().height) + 8}px`;
    };
    apply();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(apply);
    observer?.observe(header);
    return () => {
      observer?.disconnect();
      root.style.scrollPaddingTop = '';
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Each screen starts at its top.
  const onConcentrates = model.screen === 'concentrates';
  const onLotus = model.screen === 'lotus';
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [model.screen]);

  // Recipe and Lotus each have a tour, shown once on the first visit once the opening animation is gone and
  // the screen is drawn; the ? in the header replays it. Concentrates' tools carry their own tours.
  const tourScreen: PhoneTourScreen | null = onConcentrates ? null : onLotus ? 'lotus' : 'recipe';
  const [tour, setTour] = useState<PhoneTourScreen | null>(null);
  const shownTours = useRef(new Set<PhoneTourScreen>());
  useEffect(() => {
    // A tour left open by changing screens counts as seen.
    setTour(current => {
      if (current && current !== tourScreen) rememberPhoneTour(current);
      return current === tourScreen ? current : null;
    });
    if (!tourScreen || shownTours.current.has(tourScreen) || hasSeenPhoneTour(tourScreen)) return;
    const firstTarget = getPhoneTourSteps(tourScreen)[0].targetTestId;
    let tries = 0;
    let timer = 0;
    const check = () => {
      tries += 1;
      if (!document.getElementById('boot-splash') && document.querySelector(`[data-testid="${firstTarget}"]`)) {
        shownTours.current.add(tourScreen);
        setTour(tourScreen);
      } else if (tries < 60) {
        timer = window.setTimeout(check, 250);
      }
    };
    timer = window.setTimeout(check, 400);
    return () => window.clearTimeout(timer);
  }, [tourScreen]);
  const closeTour = (seen: boolean) => {
    if (tour && seen) rememberPhoneTour(tour);
    setTour(null);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!highlightWater) return;
    const timer = window.setTimeout(() => setHighlightWater(null), 1400);
    return () => window.clearTimeout(timer);
  }, [highlightWater]);

  const addSalt = (saltId: string) => {
    setPinned(previous => (previous.includes(saltId) ? previous : [...previous, saltId]));
    close();
    window.setTimeout(() => {
      document.querySelector(`[data-salt-id="${saltId}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 380);
  };
  const removeSalt = (saltId: string) => {
    setPinned(previous => previous.filter(id => id !== saltId));
    const index = SALTS.findIndex(salt => salt.id === saltId);
    if (index >= 0 && (salts.targets[saltId] ?? 0) > 0) model.actions.updateSalt(index, { target: '' });
  };
  const waterAdded = (entry: MineralWaterEntry, openEditor = false) => {
    close();
    if (openEditor) setEditWaterId(entry.id);
    else setHighlightWater(entry.id);
  };

  const status = recipe.editedFrom
    ? `Edited · ${recipe.editedFrom.name}`
    : recipe.signature
      ? 'Signature recipe'
      : recipe.isSaved
      ? 'Saved recipe'
      : recipe.source?.source ?? (recipe.name === 'Custom' ? (hasSalts ? 'Your recipe' : 'Start here') : 'Recipe');
  const title = recipe.editedFrom ? recipe.editedFrom.name : recipe.name === 'Custom' ? (hasSalts ? 'Custom recipe' : 'Pick a recipe') : recipe.name;

  return (
    <div className="phone-studio min-h-[100dvh] bg-slate-950 font-sans text-slate-100" data-testid="phone-studio">
      <header
        ref={headerRef}
        className={`sticky top-0 z-30 border-b bg-slate-950/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl transition-[border-color,box-shadow] duration-200 ${scrolled ? 'border-white/[0.07] shadow-[0_10px_30px_-12px_rgba(2,6,23,0.9)]' : 'border-transparent'}`}
      >
        <div className="mx-auto flex h-14 max-w-lg items-center gap-2.5 px-3">
          <img
            src={watermancerHeaderImage}
            alt=""
            aria-hidden="true"
            className="h-9 w-9 shrink-0 rounded-xl object-cover"
            style={{ imageRendering: 'pixelated' }}
          />
          {onLotus ? (
            <div className="min-w-0 flex-1 px-1">
              <span className="block text-[11px] font-medium uppercase tracking-[0.1em] text-slate-500">Official bottles</span>
              <h1 className="truncate text-[17px] font-semibold leading-6 text-white">Lotus drops</h1>
            </div>
          ) : onConcentrates ? (
            <div className="min-w-0 flex-1 px-1">
              <span className="block text-[11px] font-medium uppercase tracking-[0.1em] text-slate-500">Bottles to dose by the drop</span>
              <h1 className="truncate text-[17px] font-semibold leading-6 text-white">Concentrates</h1>
            </div>
          ) : (
          <button
            type="button"
            onClick={() => setSheet('library')}
            data-testid="phone-recipe-button"
            aria-label={`Recipe: ${title}. Change recipe`}
            className="min-w-0 flex-1 rounded-xl px-1 py-0.5 text-left active:bg-white/5"
          >
            <span className={`block truncate text-[11px] font-medium uppercase tracking-[0.1em] ${recipe.signature ? 'text-amber-300/90' : 'text-slate-500'}`}>{status}</span>
            <span className="flex min-w-0 items-center gap-1">
              {recipe.signature && <SignatureSigil className="mr-0.5 h-[18px] w-[18px]" />}
              <span className={`truncate text-[17px] font-semibold leading-6 ${recipe.signature ? 'signature-recipe-name' : 'text-white'}`} data-testid="phone-recipe-name">{title}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            </span>
          </button>
          )}
          {tourScreen && (
          <button
            type="button"
            onClick={() => setTour(tourScreen)}
            aria-label={`Open the ${phoneTourTitle(tourScreen)}`}
            aria-haspopup="dialog"
            data-testid="phone-tour-button"
            className="phone-press inline-flex h-11 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 active:bg-white/10 active:text-slate-200"
          >
            <CircleHelp className="h-[22px] w-[22px]" aria-hidden="true" />
          </button>
          )}
          {!onLotus && (
          <button
            type="button"
            onClick={() => setSheet('more')}
            aria-label="More"
            data-testid="phone-more-button"
            className="phone-press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-800/80 text-slate-200 active:bg-slate-700"
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          </button>
          )}
        </div>
        <div className="mx-auto max-w-lg">
          {/* The Lotus screen draws its own readings here (its drops live in the Lotus calculator). */}
          {onLotus ? <div id={LOTUS_READINGS_SLOT} /> : onConcentrates ? (
            <div role="tablist" aria-label="Concentrate workflow" className="mx-3 mb-2.5 mt-0.5 grid grid-cols-3 gap-1 rounded-2xl bg-slate-800/70 p-1" data-testid="phone-concentrate-goals">
              {CONCENTRATE_GOALS.map(goal => {
                const selected = model.concentrateGoal === goal.id;
                return (
                  <button
                    key={goal.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => model.actions.chooseConcentrateGoal(goal.id)}
                    data-testid={`phone-concentrate-goal-${goal.id}`}
                    className={`h-9 rounded-xl text-[13px] font-semibold transition-colors ${selected ? 'bg-slate-100 text-slate-950 shadow' : 'text-slate-300 active:bg-white/10'}`}
                  >
                    {goal.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <ReadingsBar readings={model.readings} onOpen={() => setSheet('composition')} onOpenTaste={() => setSheet('taste')} />
          )}
        </div>
      </header>

      {onLotus ? (
        <main className="phone-lotus mx-auto flex max-w-lg flex-col gap-3 px-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-1" data-testid="phone-lotus">
          {lotus}
        </main>
      ) : onConcentrates ? (
        <main className="phone-concentrates mx-auto flex max-w-lg flex-col gap-3 px-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-3" data-testid="phone-concentrates">
          {concentrates}
        </main>
      ) : (
      <main className="mx-auto max-w-lg pb-[calc(10rem+env(safe-area-inset-bottom))]">
        {recipe.signature && <SignatureAbout recipe={recipe.signature} onMakeConcentrate={model.actions.openSignatureConcentrate} />}
        <SaltsSection model={model} visibleIds={visibleIds} onAdd={() => setSheet('add-salt')} onRemove={removeSalt} />
        <WatersSection model={model} onAdd={() => setSheet('add-water')} onEdit={setEditWaterId} highlightId={highlightWater} />
        <div className="px-4 pb-4 pt-8 text-center">
          <button type="button" onClick={model.actions.openFullSite} className="text-[13px] font-medium text-slate-500 underline-offset-4 active:text-slate-300" data-testid="phone-full-site">
            Open the full site
          </button>
        </div>
      </main>
      )}

      <div className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 transition-[transform,opacity] duration-200 ${typing ? 'translate-y-full opacity-0' : ''}`}>
        {model.screen === 'recipe' && (
        <div className="pointer-events-auto mx-auto flex max-w-lg gap-2.5 bg-gradient-to-t from-slate-950 via-slate-950/95 to-transparent px-3 pb-2.5 pt-6">
          <button
            type="button"
            onClick={() => setSheet('save')}
            data-testid="phone-save-button"
            className="phone-press flex h-[52px] flex-[0.75] items-center justify-center gap-2 rounded-[20px] border border-white/10 bg-slate-800 text-[15px] font-semibold text-slate-100 active:bg-slate-700"
          >
            <Bookmark className="h-[18px] w-[18px]" aria-hidden="true" />
            {recipe.editedFrom ? 'Save…' : 'Save'}
          </button>
          <button
            type="button"
            onClick={model.actions.openRecipeCard}
            disabled={!hasSalts}
            data-testid="phone-recipe-card"
            className="phone-press flex h-[52px] flex-1 items-center justify-center gap-2 rounded-[20px] bg-emerald-400 text-[16px] font-semibold text-slate-950 shadow-lg shadow-emerald-950/50 active:bg-emerald-300 disabled:bg-slate-800 disabled:text-slate-500 disabled:shadow-none"
          >
            <ScrollText className="h-5 w-5" aria-hidden="true" />
            Recipe card
          </button>
        </div>
        )}
        <nav
          aria-label="Screens"
          className="pointer-events-auto border-t border-white/[0.07] bg-slate-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
          data-testid="phone-tabs"
        >
          <div className="mx-auto grid h-14 max-w-lg grid-cols-3">
            {([
              { id: 'recipe', label: 'Recipe', icon: FlaskConical, onSelect: model.actions.showRecipe },
              { id: 'lotus', label: 'Lotus', icon: null, onSelect: model.actions.showLotus },
              { id: 'concentrates', label: 'Concentrates', icon: Droplets, onSelect: model.actions.showConcentrates },
            ] as const).map(tab => {
              const current = model.screen === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={current ? 'page' : undefined}
                  onClick={() => { if (!current) tab.onSelect(); }}
                  data-testid={`phone-tab-${tab.id}`}
                  className={`phone-press flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${current ? 'text-emerald-300' : 'text-slate-500 active:text-slate-300'}`}
                >
                  {Icon
                    ? <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
                    : <img src={lotusMarkImage} alt="" aria-hidden="true" className={`h-[22px] w-[22px] object-contain ${current ? '' : 'opacity-60 grayscale'}`} />}
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {(toast || model.notice) && (
        <div
          role="status"
          className="phone-toast fixed inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[90] mx-auto flex w-fit max-w-md items-center gap-2 rounded-2xl border border-white/10 bg-slate-800/95 py-2.5 pl-4 pr-2 text-[14px] text-white shadow-2xl backdrop-blur"
          data-testid="phone-toast"
        >
          <span className="min-w-0">{toast ?? model.notice}</span>
          <button
            type="button"
            onClick={() => (toast ? setToast(null) : model.actions.dismissNotice())}
            aria-label="Dismiss"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 active:bg-white/10"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <RecipeLibrarySheet
        open={sheet === 'library'}
        onClose={close}
        model={model}
        onPicked={close}
        onBlank={() => setPinned([])}
      />
      <SaveSheet open={sheet === 'save'} onClose={close} model={model} onSaved={setToast} />
      <MoreSheet open={sheet === 'more'} onClose={close} model={model} onStartOver={() => setSheet('reset')} />
      <CompositionSheet open={sheet === 'composition'} onClose={close} readings={model.readings} />
      <TasteSheet open={sheet === 'taste'} onClose={close} readings={model.readings} />
      <AddSaltSheet open={sheet === 'add-salt'} onClose={close} hiddenIds={visibleIds} onPick={addSalt} />
      <AddWaterSheet open={sheet === 'add-water'} onClose={close} model={model} onAdded={waterAdded} />
      <EditWaterSheet entryId={editWaterId} onClose={() => setEditWaterId(null)} model={model} />
      <ConfirmSheet
        open={sheet === 'reset'}
        onClose={close}
        title="Start over?"
        body="This clears the salts, the mineral waters and the batch size. Saved recipes and waters stay."
        confirmLabel="Start over"
        onConfirm={() => {
          setPinned([]);
          model.actions.reset();
        }}
        testId="phone-reset"
      />
      {tour && (
        <ConcentrateGuidedTour
          key={tour}
          steps={getPhoneTourSteps(tour)}
          tourTitle={phoneTourTitle(tour)}
          testIdPrefix="phone-guided-tour"
          onClose={reason => closeTour(reason === 'skip')}
          onFinish={() => closeTour(true)}
        />
      )}
      {overlays}
    </div>
  );
}
