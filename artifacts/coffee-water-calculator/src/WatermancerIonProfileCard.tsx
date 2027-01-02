// Moved out of App.tsx unchanged; see the commit history there for earlier changes.
import { getOptionalSaltRecipeGroup } from './optionalSaltRecipes';
import { type ReactNode, type CSSProperties, useRef, useState, useMemo, useEffect, useId, startTransition } from 'react';
import { type IonId, ION_MAP, type SupplementalIonId, type WaterProfile, type SaltRecipe, IONS, computeKH, computeGH, ACTIVE_ION_IDS, AIKI_DEFAULT_PROFILE, RECIPES, WATERMANCER_SENSORY_PROFILE, SUPPLEMENTAL_ION_MAP } from '@/waterData';
import { type ProfilePickerSortMode, sortSavedProfileGroups } from './savedProfileSorting';
import { filterPickerGroups } from './recipePickerSearch';
import { SubmitRecipeStrip } from './SubmitRecipeButton';
import { FlaskConical, ChevronDown, ListChecks, Check, Search, Gauge, Pencil, Save, X, Trash2, Download, Import, RotateCcw, Scale, Sparkles, PinOff, Pin } from 'lucide-react';
import { createPortal } from 'react-dom';
import { SIGNATURE_RECIPE_PICKER_GROUP, findSignatureRecipe, type SignatureRecipe } from './signatureRecipes';
import { SignatureRecipeAbout } from './SignatureRecipeAbout';
import { SignatureSigil } from './SignatureSigil';
import { type WatermancerProfile, type WatermancerProfileRecipe, type IonicTargetValues, createWatermancerProfile, findProfileWithSameIons, hasWatermancerFinalReadingDrift, nextSavedProfileName, overwriteWatermancerProfileWithFinalReadings } from './watermancerProfiles';
import { type ExternalRecipe } from './externalRecipes';
import { type WateringHoleWaterRecipe } from './wateringHoleWaterRecipes';
import { LOTUS_RECIPES, type LotusRecipe } from './lotusRecipes';
import lotusMarkImage from '@assets/lotus-mark.webp';
import { EMPIRICAL_WATERS } from './empiricalWaters';
import { unscaleWatermancerTargets, watermancerTargetStrengthMultiplier } from './watermancerTargetScaling';
import { ROBERT_ASAMI_WEEK1_RECIPE_PICKER_GROUP } from './week1GuideRecipes';
import { StableNumberInput } from './components/StableNumberInput';
import { type WatermancerMatchingMode } from './watermancerPlan';
import { type WatermancerMetricValues, hasModeledWatermancerIons } from './watermancerMetricValues';
import { type WatermancerRatioEvaluation } from './watermancerRatios';
import { completeIonTotals } from './watermancerSolver';
import { type WatermancerMetricSource, WatermancerMetricSummary } from './WatermancerMetricSummary';
import { compactDockRatioReadings, formatLiveIonPpm as formatSharedLiveIonPpm, useCustomIonRatioPair } from './compactDockReadings';
import { WatermancerCompactReadings } from './WatermancerCompactReadings';
import { WatermancerBicarbonateEquivalent } from './WatermancerBicarbonateEquivalent';
import { WatermancerIonRelationshipDisplay } from './WatermancerIonRelationshipDisplay';
import { WatermancerCustomIonRatio } from './WatermancerCustomIonRatio.tsx';

export const OPTIONAL_SALT_RECIPE_PICKER_GROUP = getOptionalSaltRecipeGroup();

const ION_TOOLTIP_KEYWORDS = /\b(acid(?:ity|ic)?|sweet(?:ness)?|dull|bitter|dry|smooth(?:er)?|full(?:er)?|sour|metallic|salty|brackish|chalky|harsh|clear|bright|flavor)\b/gi;

function renderIonTooltipText(text: string): ReactNode {
  return text.split(ION_TOOLTIP_KEYWORDS).map((part, index) =>
    index % 2 === 1
      ? <strong key={`${part}-${index}`} className="font-semibold text-cyan-200">{part}</strong>
      : part,
  );
}
export type WatermancerTargetSourceId = 'none' | 'safe-profile' | 'salt-table' | `profile:${string}` | `saved:${string}` | `recipe:${string}` | `external:${string}` | `watering-hole:${string}` | `lotus:${string}` | `reference:${string}`;
export type WatermancerComparisonProfile = {
  id: string;
  name: string;
  targets: Partial<Record<IonId, number>>;
};

// Ratio matching remains implemented for saved/imported sessions, but the
// controls stay hidden until the target-value workflow is ready to expose it.
export const SHOW_WATERMANCER_RATIO_CONTROLS = false;

type IonVisualStyle = CSSProperties & Record<`--ion-${string}`, string>;

export function ionVisualStyle(id: IonId): IonVisualStyle {
  const color = ION_MAP[id].color;
  return {
    '--ion-fg': color.foreground,
    '--ion-light-fg': color.lightForeground,
    '--ion-soft': color.soft,
    '--ion-border': color.border,
    '--ion-bar': color.bar,
    '--ion-shadow': color.shadow,
  };
}

function formatLiveIonPpm(value: number): string {
  return formatSharedLiveIonPpm(value);
}

type RecipePickerOption = {
  value: string;
  label: string;
  /** 'signature' marks the owner's own recipes with the sigil and a shimmering name; 'lotus' shows the Lotus mark. */
  flair?: 'signature' | 'lotus';
  /** A short note beside the name, where the list has room for one (the phone). */
  hint?: string;
};

export type RecipePickerGroup = {
  label: string;
  options: RecipePickerOption[];
  accent: 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose';
  /** 'signature' heads the group with the sigil and a shimmering label; 'lotus' with the Lotus mark. */
  flair?: 'signature' | 'lotus';
};

/** Lotus Coffee Products' own recipes, headed by their mark. */
export function lotusRecipePickerGroup(): RecipePickerGroup {
  return {
    label: 'Lotus Coffee',
    accent: 'rose',
    flair: 'lotus',
    options: LOTUS_RECIPES.map(recipe => ({
      value: `lotus:${recipe.id}`,
      label: recipe.name,
      flair: 'lotus' as const,
    })),
  };
}

function LotusMark({ className }: { className: string }) {
  return <img src={lotusMarkImage} alt="" aria-hidden="true" className={`shrink-0 object-contain ${className}`} />;
}

const PROFILE_PICKER_SORT_OPTIONS: Array<{
  mode: ProfilePickerSortMode;
  label: string;
}> = [
  { mode: 'name-asc', label: 'Name · A–Z' },
  { mode: 'newest-first', label: 'Date added · Newest first' },
  { mode: 'oldest-first', label: 'Date added · Oldest first' },
];

export function sortProfilePickerGroups(
  groups: RecipePickerGroup[],
  sortMode: ProfilePickerSortMode,
  savedValues: string[],
): RecipePickerGroup[] {
  return sortSavedProfileGroups(groups, sortMode, savedValues);
}

export function MineralRecipePicker({
  value,
  groups,
  onChange,
  sortMode,
  sortableValues = [],
  onSortModeChange,
  ariaLabel = 'Select mineral recipe',
  testId,
  fullWidth = false,
  placeholder,
}: {
  value: string;
  groups: RecipePickerGroup[];
  onChange: (value: string) => void;
  sortMode: ProfilePickerSortMode;
  sortableValues?: string[];
  onSortModeChange?: (mode: ProfilePickerSortMode) => void;
  ariaLabel?: string;
  testId?: string;
  /** Stretch the trigger across its container instead of the compact header width. */
  fullWidth?: boolean;
  /** Shown when the value is not in the list, instead of borrowing the first entry's name. */
  placeholder?: string;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const sortButtonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const searchRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuPosition, setMenuPosition] = useState({
    top: 0,
    left: 0,
    width: 240,
    maxHeight: 360,
    openAbove: false,
  });
  const options = useMemo(() => groups.flatMap(group => group.options), [groups]);
  const selectedOption = options.find(option => option.value === value) ?? (placeholder ? undefined : options[0]);
  // The search narrows what the open list shows; the arrow keys and Enter move through those entries only.
  const visibleGroups = useMemo(() => filterPickerGroups(groups, query), [groups, query]);
  const visibleOptions = useMemo(() => visibleGroups.flatMap(group => group.options), [visibleGroups]);
  const visibleKey = visibleOptions.map(option => option.value).join('\n');
  const searching = query.trim() !== '';
  const [sorting, setSorting] = useState(false);
  const canSort = Boolean(onSortModeChange)
    && options.some(option => sortableValues.includes(option.value));

  const updatePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const belowSpace = window.innerHeight - rect.bottom - 12;
    const aboveSpace = rect.top - 12;
    const openAbove = belowSpace < 240 && aboveSpace > belowSpace;
    const maxHeight = Math.max(180, Math.min(360, openAbove ? aboveSpace : belowSpace));
    setMenuPosition({
      top: openAbove ? rect.top - maxHeight - 6 : rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 260),
      maxHeight,
      openAbove,
    });
  };

  useEffect(() => {
    // A search starts on its first match; otherwise the list opens on the chosen entry. Keyed on the entries
    // themselves, so a parent re-render with the same list doesn't move the highlight.
    setActiveIndex(searching ? 0 : Math.max(0, visibleOptions.findIndex(option => option.value === value)));
  }, [value, visibleKey, searching]);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const handleViewportChange = () => updatePosition();
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);
    return () => {
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (open) optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  useEffect(() => {
    if (!open) {
      setSorting(false);
      setQuery('');
      return;
    }
    // Ready to type on a computer. On a touch screen the keyboard waits for a tap on the box, so it doesn't
    // cover the list the moment it opens.
    if (window.matchMedia?.('(pointer: fine)').matches) searchRef.current?.focus({ preventScroll: true });
  }, [open]);

  const selectOption = (option: RecipePickerOption) => {
    onChange(option.value);
    setSorting(false);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      moveActive(event.key);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        const option = visibleOptions[activeIndex];
        if (option) selectOption(option);
      }
      return;
    }
    // Typing on the picker button starts a search with that letter.
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      setSorting(false);
      setQuery(previous => previous + event.key);
      setOpen(true);
      requestAnimationFrame(() => searchRef.current?.focus({ preventScroll: true }));
    }
  };

  const moveActive = (key: string) => {
    const last = visibleOptions.length - 1;
    if (last < 0) return;
    setActiveIndex(previous => key === 'Home'
      ? 0
      : key === 'End'
      ? last
      : Math.min(last, Math.max(0, previous + (key === 'ArrowUp' ? -1 : 1))));
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // Home and End move the text cursor once something is typed.
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || (query === '' && (event.key === 'Home' || event.key === 'End'))) {
      event.preventDefault();
      moveActive(event.key);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const option = visibleOptions[activeIndex];
      if (option) selectOption(option);
    } else if (event.key === 'Escape' && query) {
      // The first Escape clears the search; the next one closes the list.
      event.preventDefault();
      event.stopPropagation();
      setQuery('');
    }
  };

  const accentStyles = {
    cyan: 'text-cyan-200',
    violet: 'text-violet-200',
    emerald: 'text-emerald-200',
    amber: 'text-amber-200',
    rose: 'text-rose-200',
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        data-testid={testId}
        onClick={() => setOpen(previous => !previous)}
        onKeyDown={handleKeyDown}
        className={`inline-flex h-10 ${fullWidth ? 'w-full' : 'max-w-[260px]'} items-center gap-2 rounded-xl border px-3 text-left text-[11px] font-semibold transition focus:outline-none focus:ring-2 focus:ring-indigo-300/70 ${
          selectedOption?.flair === 'signature'
            ? 'signature-recipe-trigger border-amber-200/45 bg-gradient-to-r from-amber-950/40 via-slate-950/90 to-cyan-950/70 text-amber-50 hover:border-cyan-200/70'
            : open
            ? 'border-cyan-300/70 bg-indigo-900/80 text-white shadow-lg shadow-cyan-950/30'
            : 'border-indigo-300/35 bg-gradient-to-r from-indigo-950/80 via-slate-900/80 to-cyan-950/70 text-indigo-100 hover:border-cyan-300/60 hover:text-white'
        }`}
      >
        {selectedOption?.flair === 'signature'
          ? <SignatureSigil className="h-4 w-4" />
          : selectedOption?.flair === 'lotus'
          ? <LotusMark className="h-4 w-4" />
          : <FlaskConical className="h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />}
        <span className={`min-w-0 flex-1 truncate ${selectedOption?.flair === 'signature' ? 'signature-recipe-name' : ''}`}>{selectedOption?.label ?? placeholder ?? 'Custom'}</span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-cyan-300 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && createPortal(
        <div
          ref={menuRef}
          role="dialog"
          aria-label={sorting ? 'Sort saved profiles' : 'Mineral recipes'}
          onKeyDown={event => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            if (sorting) {
              setSorting(false);
              sortButtonRef.current?.focus();
            } else {
              setOpen(false);
              triggerRef.current?.focus();
            }
          }}
          className="fixed z-[100] overflow-y-auto rounded-2xl border border-cyan-300/30 bg-slate-950/95 p-1.5 shadow-2xl shadow-indigo-950/60 ring-1 ring-white/10 backdrop-blur-xl"
          style={{
            top: menuPosition.top,
            left: menuPosition.left,
            width: menuPosition.width,
            maxHeight: menuPosition.maxHeight,
          }}
        >
          {!sorting && (
            <div className="sticky -top-1.5 z-[1] -mx-1.5 -mt-1.5 mb-1 bg-slate-950 px-1.5 pb-1 pt-1.5">
              <label className="relative block">
                <span className="sr-only">Search recipes</span>
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" aria-hidden="true" />
                <input
                  ref={searchRef}
                  type="search"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls={listboxId}
                  aria-autocomplete="list"
                  aria-activedescendant={visibleOptions[activeIndex] ? `${listboxId}-${activeIndex}` : undefined}
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search"
                  autoComplete="off"
                  spellCheck={false}
                  data-testid="recipe-picker-search"
                  className="h-9 w-full rounded-xl border border-slate-700 bg-slate-900/80 pl-8 pr-2 text-base text-slate-100 placeholder:text-slate-500 focus:border-cyan-300/60 focus:outline-none focus:ring-1 focus:ring-cyan-300/40 sm:text-xs"
                />
              </label>
            </div>
          )}
          {canSort && (
            <button
              ref={sortButtonRef}
              type="button"
              onClick={() => setSorting(true)}
              aria-expanded={sorting}
              aria-haspopup="dialog"
              className="mb-1 flex w-full items-center gap-2 rounded-xl border border-indigo-300/20 bg-indigo-500/10 px-2.5 py-2 text-left text-[11px] font-semibold text-indigo-100 transition hover:border-cyan-300/40 hover:bg-cyan-500/10 hover:text-white"
            >
              <ListChecks className="h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
              <span>Sort saved</span>
            </button>
          )}
          {sorting ? (
            <div className="rounded-xl border border-cyan-300/20 bg-cyan-500/[0.06] p-2">
              <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-200">
                  <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                  Sort saved profiles
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSorting(false);
                    sortButtonRef.current?.focus();
                  }}
                  className="rounded-md px-1.5 py-1 text-[10px] font-semibold text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  Done
                </button>
              </div>
              <div role="radiogroup" aria-label="Saved profile sort order" className="space-y-1">
                {PROFILE_PICKER_SORT_OPTIONS.map(option => (
                  <button
                    key={option.mode}
                    type="button"
                    role="radio"
                    aria-checked={sortMode === option.mode}
                    onClick={() => onSortModeChange?.(option.mode)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[11px] transition ${
                      sortMode === option.mode
                        ? 'bg-cyan-400/15 text-cyan-50 ring-1 ring-cyan-300/35'
                        : 'text-slate-300 hover:bg-indigo-400/10 hover:text-white'
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full border ${
                      sortMode === option.mode
                        ? 'border-cyan-200 bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.7)]'
                        : 'border-slate-500'
                    }`} aria-hidden="true" />
                    <span>{option.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : visibleOptions.length === 0 ? (
            <p className="px-2.5 py-3 text-[11px] text-slate-400" data-testid="recipe-picker-empty">Nothing matches this search.</p>
          ) : (
            <div id={listboxId} role="listbox" aria-label="Mineral recipes">
              {visibleGroups.map(group => (
                <div key={group.label} role="group" aria-label={group.label} className="mb-1.5 last:mb-0">
                  <div className={`flex items-center gap-2 px-2.5 pb-1 pt-2 text-[9px] font-bold uppercase tracking-[0.18em] ${accentStyles[group.accent]}`}>
                    {group.flair === 'signature'
                      ? <SignatureSigil className="h-3 w-3" />
                      : group.flair === 'lotus'
                      ? <LotusMark className="h-3.5 w-3.5" />
                      : <span className="h-1.5 w-1.5 rounded-full bg-current shadow-[0_0_8px_currentColor]" aria-hidden="true" />}
                    <span className={group.flair === 'signature' ? 'signature-recipe-name' : undefined}>{group.label}</span>
                  </div>
                  {group.options.map(option => {
                    const optionIndex = visibleOptions.findIndex(item => item.value === option.value);
                    const selected = option.value === value;
                    const active = optionIndex === activeIndex;
                    const signature = option.flair === 'signature';
                    return (
                      <button
                        key={option.value}
                        id={`${listboxId}-${optionIndex}`}
                        ref={element => { optionRefs.current[optionIndex] = element; }}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onMouseEnter={() => setActiveIndex(optionIndex)}
                        onClick={() => selectOption(option)}
                        className={`flex w-full scroll-mt-12 items-center gap-2 rounded-xl px-2.5 text-left text-[11px] transition ${
                          signature
                            ? `signature-recipe-option my-0.5 py-2.5 ${selected ? 'bg-cyan-400/15 text-cyan-50' : active ? 'bg-indigo-400/15 text-indigo-50' : 'bg-gradient-to-r from-amber-300/[0.08] via-cyan-400/[0.06] to-transparent text-slate-200'}`
                            : `py-2 ${selected
                              ? 'bg-cyan-400/15 text-cyan-50 ring-1 ring-cyan-300/35'
                              : active
                              ? 'bg-indigo-400/15 text-indigo-50'
                              : 'text-slate-300 hover:bg-indigo-400/10 hover:text-white'}`
                        }`}
                      >
                        {signature
                          ? <SignatureSigil className="h-[18px] w-[18px] -ml-0.5" />
                          : <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${selected ? 'bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]' : 'bg-slate-700'}`} aria-hidden="true" />}
                        <span className={`min-w-0 flex-1 truncate ${signature ? 'signature-recipe-name text-[12px]' : ''}`}>{option.label}</span>
                        {selected && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}

export function WatermancerIonProfileCard({
  ions,
  currentFinalIons,
  finalReadingsAvailable,
  supplementalIons,
  silicaTargetEnabled,
  silicaTargetPpmInput,
  onSilicaTargetPpmInputChange,
  targetIons,
  effectiveTargetIons,
  strengthPercent,
  onStrengthPercentChange,
  onTasteFeedback,
  profiles,
  activeProfileId,
  wmProfiles,
  allRecipes,
  savedRecipes,
  externalRecipes,
  wateringHoleWaterRecipes,
  lotusRecipes,
  referenceWaters,
  comparisonProfiles,
  profileSortMode,
  savedProfileValues,
  onProfileSortModeChange,
  watermancerTargetSource,
  onTargetSourceChange,
  onTargetOverrideChange,
  captureRecipe,
  onOpenSignatureConcentrate,
  onSaveWmProfile,
  onDeleteWmProfile,
  onDeleteRecipe,
  onRenameRecipe,
  hasSaltRecipeTargets,
  onSendRecipeToConcentrate,
  onShareRecipe,
  shareStatus,
  onImportRecipeFile,
  onReset,
   onOpenIonRatios,
}: {
  ions: Partial<Record<IonId, number>>;
  currentFinalIons: Partial<Record<IonId, number>>;
  finalReadingsAvailable: boolean;
  supplementalIons: Partial<Record<SupplementalIonId, number>>;
  silicaTargetEnabled: boolean;
  silicaTargetPpmInput: string;
  onSilicaTargetPpmInputChange: (value: string) => void;
  targetIons: Partial<Record<IonId, number>>;
  effectiveTargetIons: Partial<Record<IonId, number>>;
  strengthPercent: number;
  onStrengthPercentChange: (value: number) => void;
  /** Opens the tasting form, offered once a saved profile or recipe is chosen (owner, 2026-12-27). */
  onTasteFeedback?: () => void;
  profiles: WaterProfile[];
  activeProfileId: string;
  wmProfiles: WatermancerProfile[];
  allRecipes: SaltRecipe[];
  savedRecipes: SaltRecipe[];
  externalRecipes: ExternalRecipe[];
  wateringHoleWaterRecipes: WateringHoleWaterRecipe[];
  lotusRecipes: LotusRecipe[];
  referenceWaters: typeof EMPIRICAL_WATERS;
  comparisonProfiles: WatermancerComparisonProfile[];
  profileSortMode: ProfilePickerSortMode;
  savedProfileValues: string[];
  onProfileSortModeChange: (mode: ProfilePickerSortMode) => void;
  watermancerTargetSource: WatermancerTargetSourceId;
  /** restoreRecipe: picked from the list, so a saved profile's waters and salts come back too. */
  onTargetSourceChange: (source: WatermancerTargetSourceId, options?: { restoreRecipe?: boolean }) => void;
  onTargetOverrideChange: (targets: IonicTargetValues | null) => void;
  /** The waters and salts in the mix now, if there are any. */
  captureRecipe?: () => WatermancerProfileRecipe | undefined;
  onOpenSignatureConcentrate?: (recipe: SignatureRecipe) => void;
  onSaveWmProfile: (profile: WatermancerProfile) => void;
  onDeleteWmProfile: (id: string) => void;
  onDeleteRecipe: (id: string) => void;
  onRenameRecipe: (id: string, name: string) => void;
  hasSaltRecipeTargets: boolean;
  onSendRecipeToConcentrate: () => void;
  onShareRecipe: () => void;
  shareStatus: 'idle' | 'downloaded' | 'shared' | 'error';
  onImportRecipeFile: (file: File) => void;
  onReset: () => void;
   onOpenIonRatios: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editingSilicaTarget, setEditingSilicaTarget] = useState(false);
  const [editingIonId, setEditingIonId] = useState<IonId | null>(null);
  const [draftTargets, setDraftTargets] = useState<Partial<Record<IonId, string>>>({});
  const [namingMode, setNamingMode] = useState<'new' | null>(null);
  const [newName, setNewName] = useState('');
  const [draftProfileName, setDraftProfileName] = useState('');
  const [recipeRenameMessage, setRecipeRenameMessage] = useState('');
  const [zeroProfileNamePromptOpen, setZeroProfileNamePromptOpen] = useState(false);
  /** The ion values the Save button is about to keep, while their name is asked for. */
  const [savingIons, setSavingIons] = useState<{
    ions: IonicTargetValues;
    fromMix: boolean;
    recipe?: WatermancerProfileRecipe;
    /** A profile that already has these values: noted in the form instead of a pop-up (owner, 2026-12-27). */
    sameAs?: string;
  } | null>(null);
  const zeroProfileSaveInFlightRef = useRef(false);
  const importRecipeInputRef = useRef<HTMLInputElement>(null);
  const [compareProfilesOpen, setCompareProfilesOpen] = useState(false);
  const [strengthPopoverOpen, setStrengthPopoverOpen] = useState(false);
  const strengthPopoverRef = useRef<HTMLDivElement>(null);
  const [comparisonLeftId, setComparisonLeftId] = useState(comparisonProfiles[0]?.id ?? '');
  const [comparisonRightId, setComparisonRightId] = useState(comparisonProfiles[1]?.id ?? comparisonProfiles[0]?.id ?? '');

  useEffect(() => {
    if (!comparisonProfiles.some(profile => profile.id === comparisonLeftId)) {
      setComparisonLeftId(comparisonProfiles[0]?.id ?? '');
    }
    if (!comparisonProfiles.some(profile => profile.id === comparisonRightId)) {
      setComparisonRightId(comparisonProfiles[1]?.id ?? comparisonProfiles[0]?.id ?? '');
    }
  }, [comparisonLeftId, comparisonProfiles, comparisonRightId]);

  useEffect(() => {
    if (!silicaTargetEnabled) setEditingSilicaTarget(false);
  }, [silicaTargetEnabled]);

  useEffect(() => {
    if (!strengthPopoverOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!strengthPopoverRef.current?.contains(event.target as Node)) {
        setStrengthPopoverOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setStrengthPopoverOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [strengthPopoverOpen]);

  const comparisonLeft = comparisonProfiles.find(profile => profile.id === comparisonLeftId);
  const comparisonRight = comparisonProfiles.find(profile => profile.id === comparisonRightId);
  const comparisonGhKhRatio = (profile: WatermancerComparisonProfile | undefined): number | null => {
    if (!profile) return null;
    const totals = Object.fromEntries(
      IONS.map(ion => [ion.id, Number(profile.targets[ion.id] ?? 0)]),
    ) as Record<IonId, number>;
    const kh = computeKH(totals);
    return kh > 0 ? computeGH(totals) / kh : null;
  };
  const comparisonLeftGhKh = comparisonGhKhRatio(comparisonLeft);
  const comparisonRightGhKh = comparisonGhKhRatio(comparisonRight);
  const comparisonGhKhDifference = comparisonLeftGhKh !== null && comparisonRightGhKh !== null
    ? comparisonRightGhKh - comparisonLeftGhKh
    : null;
  const comparisonIonLoad = (profile: WatermancerComparisonProfile | undefined): number => (
    profile
      ? ACTIVE_ION_IDS.reduce((total, id) => total + Math.max(Number(profile.targets[id] ?? 0), 0), 0)
      : 0
  );
  const comparisonLeftIonLoad = comparisonIonLoad(comparisonLeft);
  const comparisonRightIonLoad = comparisonIonLoad(comparisonRight);
  const comparisonShapeMatch = comparisonLeftIonLoad > 0 && comparisonRightIonLoad > 0
    ? Math.max(0, Math.min(1, 1 - (
      ACTIVE_ION_IDS.reduce((total, id) => (
        total + Math.abs(
          (Number(comparisonLeft?.targets[id] ?? 0) / comparisonLeftIonLoad)
          - (Number(comparisonRight?.targets[id] ?? 0) / comparisonRightIonLoad),
        )
      ), 0) / 2)))
    : null;
  const comparisonPickerGroups = useMemo<RecipePickerGroup[]>(() => sortProfilePickerGroups([{
    label: 'Watermancer profiles',
    accent: 'cyan',
    options: comparisonProfiles.map(profile => ({
      value: profile.id,
      label: profile.name,
    })),
  }], profileSortMode, savedProfileValues), [
    comparisonProfiles,
    profileSortMode,
    savedProfileValues,
  ]);

  const currentDropdownValue = watermancerTargetSource === 'safe-profile'
    ? `profile:${AIKI_DEFAULT_PROFILE.id}`
    : watermancerTargetSource === 'none' ? '' : watermancerTargetSource;
  // Watermancer opens with no target until one is picked or typed in (owner's pick, 2026-12-26).
  const hasTarget = watermancerTargetSource !== 'none' || ACTIVE_ION_IDS.some(id => (targetIons[id] ?? 0) > 0);

  const selectedTargetSourceUrl = (() => {
    if (currentDropdownValue.startsWith('profile:')) {
      const profileId = currentDropdownValue.slice('profile:'.length);
      const referenceWater = referenceWaters.find(
        water => `${water.id}-ionic-profile` === profileId,
      );
      return referenceWater?.sourceUrl;
    }
    if (currentDropdownValue.startsWith('recipe:')) {
      return allRecipes.find(
        recipe => recipe.id === currentDropdownValue.slice('recipe:'.length),
      )?.sourceUrl;
    }
    if (currentDropdownValue.startsWith('saved:')) {
      return wmProfiles.find(
        profile => profile.id === currentDropdownValue.slice('saved:'.length),
      )?.sourceUrl;
    }
    if (currentDropdownValue.startsWith('external:')) {
      return externalRecipes.find(
        recipe => recipe.id === currentDropdownValue.slice('external:'.length),
      )?.sourceUrl;
    }
    if (currentDropdownValue.startsWith('lotus:')) {
      return lotusRecipes.find(
        recipe => recipe.id === currentDropdownValue.slice('lotus:'.length),
      )?.sourceUrl;
    }
    return undefined;
  })();

  const selectedTargetSourceName = (() => {
    if (currentDropdownValue.startsWith('profile:')) {
      return profiles.find(
        profile => profile.id === currentDropdownValue.slice('profile:'.length),
      )?.name ?? 'selected Empirical Water profile';
    }
    if (currentDropdownValue.startsWith('saved:')) {
      return wmProfiles.find(
        profile => profile.id === currentDropdownValue.slice('saved:'.length),
      )?.name ?? 'selected saved profile';
    }
    if (currentDropdownValue.startsWith('recipe:')) {
      return allRecipes.find(
        recipe => recipe.id === currentDropdownValue.slice('recipe:'.length),
      )?.name ?? 'selected recipe';
    }
    if (currentDropdownValue.startsWith('watering-hole:')) {
      return wateringHoleWaterRecipes.find(
        recipe => recipe.id === currentDropdownValue.slice('watering-hole:'.length),
      )?.name ?? 'selected Watering Hole finished-water recipe';
    }
    if (currentDropdownValue.startsWith('lotus:')) {
      return lotusRecipes.find(
        recipe => recipe.id === currentDropdownValue.slice('lotus:'.length),
      )?.name ?? 'selected Lotus recipe';
    }
    return externalRecipes.find(
      recipe => recipe.id === currentDropdownValue.slice('external:'.length),
    )?.name ?? 'selected Watering Hole recipe';
  })();

  const handleDropdownChange = (value: string) => {
    cancelEditing();
    // The picker closes at once; the new target (which redraws most of Watermancer) renders right after, without
    // holding up the tap (sweep 2, 2026-12-26: picking a recipe took about 0.5 s to respond).
    startTransition(() => {
      onTargetSourceChange(value as WatermancerTargetSourceId, { restoreRecipe: true });
    });
  };

  const startEditing = () => {
    const baseTargets = unscaleWatermancerTargets(targetIons, strengthPercent);
    setDraftTargets(
      Object.fromEntries(
        ACTIVE_ION_IDS.map(id => [id, String(baseTargets[id] ?? 0)]),
      ) as Partial<Record<IonId, string>>,
    );
    const selectedProfileId = currentDropdownValue.startsWith('saved:')
      ? currentDropdownValue.slice('saved:'.length)
      : '';
    const selectedRecipeId = currentDropdownValue.startsWith('recipe:')
      ? currentDropdownValue.slice('recipe:'.length)
      : '';
    const selectedProfileName = wmProfiles.find(profile => profile.id === selectedProfileId)?.name;
    const selectedRecipeName = savedRecipes.find(recipe => recipe.id === selectedRecipeId)?.name;
    setDraftProfileName(selectedProfileName ?? selectedRecipeName ?? '');
    setRecipeRenameMessage('');
    setEditing(true);
    setEditingIonId(null);
    setNamingMode(null);
    setNewName('');
  };

  const startIonEditing = (id: IonId) => {
    if (editing || editingIonId !== null) {
      setEditing(false);
      setEditingIonId(id);
      setNamingMode(null);
      setDraftProfileName('');
      setRecipeRenameMessage('');
      return;
    }
    setDraftTargets(
      Object.fromEntries(
        ACTIVE_ION_IDS.map(targetId => [targetId, String(targetIons[targetId] ?? 0)]),
      ) as Partial<Record<IonId, string>>,
    );
    setEditing(false);
    setEditingIonId(id);
    setNamingMode(null);
    setNewName('');
    setDraftProfileName('');
    setRecipeRenameMessage('');
  };

  const cancelEditing = () => {
    setSavingIons(null);
    setEditing(false);
    setEditingIonId(null);
    setDraftTargets({});
    setNamingMode(null);
    setNewName('');
    setDraftProfileName('');
    setRecipeRenameMessage('');
    onTargetOverrideChange(null);
  };

  const draftAsTargets = (): IonicTargetValues => Object.fromEntries(
    ACTIVE_ION_IDS.map(id => {
      const val = parseFloat(draftTargets[id] ?? '0');
      return [id, Number.isFinite(val) && val >= 0 ? val : 0];
    }),
  ) as IonicTargetValues;

  const handleSaveAsNew = () => {
    if (!newName.trim()) return;
    const targets = draftAsTargets();
    const profile = createWatermancerProfile(newName.trim(), targets);
    onSaveWmProfile(profile);
    onTargetSourceChange(`saved:${profile.id}` as WatermancerTargetSourceId);
    finishEditing();
  };

  // Save keeps what the water is now: the final mix once there is one, else the targets shown.
  const ionsToSave = finalReadingsAvailable ? currentFinalIons : effectiveTargetIons;
  const hasIonsToSave = ACTIVE_ION_IDS.some(id => Number(ionsToSave[id] ?? 0) >= 0.005);

  const startSavingCurrent = () => {
    const ions = Object.fromEntries(
      ACTIVE_ION_IDS.map(id => [id, Math.max(Number(ionsToSave[id] ?? 0), 0)]),
    ) as IonicTargetValues;
    // The target in use is named first, even when it is not in the comparison list.
    const same = findProfileWithSameIons(
      [{ name: selectedTargetSourceName, targets: targetIons }, ...comparisonProfiles],
      ions,
    );
    setNewName(nextSavedProfileName(wmProfiles));
    setSavingIons({
      ions,
      fromMix: finalReadingsAvailable,
      recipe: finalReadingsAvailable ? captureRecipe?.() : undefined,
      sameAs: same?.name,
    });
  };

  const handleSaveCurrent = () => {
    const name = newName.trim();
    if (!savingIons || !name) return;
    const profile = createWatermancerProfile(
      name,
      savingIons.ions,
      savingIons.fromMix ? { finishedIons: savingIons.ions, recipe: savingIons.recipe } : undefined,
    );
    onSaveWmProfile(profile);
    onTargetSourceChange(`saved:${profile.id}` as WatermancerTargetSourceId);
    finishEditing();
  };

  const startZeroProfileCreation = () => {
    setNewName('');
    setZeroProfileNamePromptOpen(true);
  };

  const cancelZeroProfileCreation = () => {
    setZeroProfileNamePromptOpen(false);
    setNewName('');
  };

  const handleCreateZeroProfile = () => {
    const name = newName.trim();
    if (!zeroProfileNamePromptOpen || !name || zeroProfileSaveInFlightRef.current) return;

    zeroProfileSaveInFlightRef.current = true;
    try {
      const zeroTargets = Object.fromEntries(
        ACTIVE_ION_IDS.map(id => [id, 0]),
      ) as IonicTargetValues;
      const profile = createWatermancerProfile(name, zeroTargets);
      onSaveWmProfile(profile);
      onTargetSourceChange(`saved:${profile.id}` as WatermancerTargetSourceId);
      setZeroProfileNamePromptOpen(false);
      finishEditing();
    } finally {
      zeroProfileSaveInFlightRef.current = false;
    }
  };

  const selectedSavedProfile = currentDropdownValue.startsWith('saved:')
    ? wmProfiles.find(profile => profile.id === currentDropdownValue.slice('saved:'.length))
    : undefined;
  const finalReadingsDifferFromSelectedProfile = finalReadingsAvailable
    && hasWatermancerFinalReadingDrift(selectedSavedProfile, currentFinalIons);
  const selectedSignatureRecipe = currentDropdownValue.startsWith('recipe:')
    ? findSignatureRecipe(currentDropdownValue.slice('recipe:'.length))
    : undefined;
  const selectedSavedRecipe = currentDropdownValue.startsWith('recipe:')
    ? savedRecipes.find(recipe => recipe.id === currentDropdownValue.slice('recipe:'.length))
    : undefined;

  const handleDeleteSelectedProfile = () => {
    if (!selectedSavedProfile) return;
    if (!window.confirm(`Delete saved profile “${selectedSavedProfile.name}”?`)) return;
    onDeleteWmProfile(selectedSavedProfile.id);
    finishEditing();
  };

  const handleDeleteSelectedRecipe = () => {
    if (!selectedSavedRecipe) return;
    if (!window.confirm(`Delete saved recipe “${selectedSavedRecipe.name}”?`)) return;
    onDeleteRecipe(selectedSavedRecipe.id);
    finishEditing();
  };

  const handleOverwrite = () => {
    const name = draftProfileName.trim();
    if (!selectedSavedProfile || !name) return;
    const targets = draftAsTargets();
    const { recipe, ...rest } = selectedSavedProfile;
    // New ion values no longer come from the saved waters and salts.
    const keepRecipe = recipe && findProfileWithSameIons([selectedSavedProfile], targets);
    onSaveWmProfile({
      ...rest,
      name,
      targets,
      ...(keepRecipe ? { recipe } : {}),
    });
    finishEditing();
  };

  const handleRenameSelectedRecipe = () => {
    const name = draftProfileName.trim();
    if (!selectedSavedRecipe || !name) return;
    if (name === selectedSavedRecipe.name) {
      setRecipeRenameMessage('Recipe name is unchanged.');
      return;
    }
    onRenameRecipe(selectedSavedRecipe.id, name);
    setDraftProfileName(name);
    setRecipeRenameMessage('Recipe renamed.');
  };

  // Save → "Update" on a selected saved profile: the button is the confirmation (owner, 2026-12-27).
  const handleOverwriteWithFinalReadings = () => {
    if (
      !selectedSavedProfile
      || !finalReadingsAvailable
      || !hasWatermancerFinalReadingDrift(selectedSavedProfile, currentFinalIons)
    ) return;
    onSaveWmProfile(
      overwriteWatermancerProfileWithFinalReadings(selectedSavedProfile, currentFinalIons, captureRecipe?.()),
    );
    setZeroProfileNamePromptOpen(false);
    finishEditing();
  };

  const finishEditing = () => {
    setSavingIons(null);
    setEditing(false);
    setEditingIonId(null);
    setNamingMode(null);
    setNewName('');
    setDraftProfileName('');
    setRecipeRenameMessage('');
    setDraftTargets({});
    onTargetOverrideChange(null);
  };

  const updateDraft = (id: IonId, value: string) => {
    const nextDraft = { ...draftTargets, [id]: value };
    setDraftTargets(nextDraft);
    onTargetOverrideChange(Object.fromEntries(
      ACTIVE_ION_IDS.map(targetId => {
        const parsed = parseFloat(nextDraft[targetId] ?? '0');
        return [targetId, Number.isFinite(parsed) && parsed >= 0 ? parsed : 0];
      }),
    ) as IonicTargetValues);
  };

  const isEditingAny = editing || editingIonId !== null;
  const nameForm = zeroProfileNamePromptOpen
    ? 'zero'
    : savingIons
      ? 'current'
      : isEditingAny && namingMode === 'new' ? 'draft' : null;
  const canOverwrite = Boolean(selectedSavedProfile);
  const savedTargetSourcePickerGroups = useMemo<RecipePickerGroup[]>(() => {
    if (wmProfiles.length === 0 && savedRecipes.length === 0) return [];
    const group: RecipePickerGroup = {
      label: 'My saved profiles',
      accent: 'violet',
      options: [
        ...wmProfiles.map(profile => ({
          value: `saved:${profile.id}`,
          label: `Profile · ${profile.name}`,
        })),
        ...savedRecipes.map(recipe => ({
          value: `recipe:${recipe.id}`,
          label: `Recipe · ${recipe.name}`,
        })),
      ],
    };
    return sortProfilePickerGroups([group], profileSortMode, savedProfileValues);
  }, [profileSortMode, savedProfileValues, savedRecipes, wmProfiles]);
  const builtInTargetSourcePickerGroups = useMemo<RecipePickerGroup[]>(() => [
    {
      label: SIGNATURE_RECIPE_PICKER_GROUP.label,
      accent: 'amber',
      flair: 'signature',
      options: SIGNATURE_RECIPE_PICKER_GROUP.options,
    },
    {
      label: 'Kimoi.coffee Recipes',
      accent: 'emerald',
      options: RECIPES.map(recipe => ({
        value: `recipe:${recipe.id}`,
        label: `${recipe.id === 'kimoi' ? '⭐ ' : ''}${recipe.name}`,
      })),
    },
    {
      label: ROBERT_ASAMI_WEEK1_RECIPE_PICKER_GROUP.label,
      accent: 'amber',
      options: ROBERT_ASAMI_WEEK1_RECIPE_PICKER_GROUP.options,
    },
    ...(OPTIONAL_SALT_RECIPE_PICKER_GROUP
      ? [{
          label: OPTIONAL_SALT_RECIPE_PICKER_GROUP.label,
          accent: 'violet' as const,
          options: OPTIONAL_SALT_RECIPE_PICKER_GROUP.options,
        }]
      : []),
    {
      label: 'Empirical Water Profiles',
      accent: 'cyan',
      options: profiles
        .filter(profile => profile.id !== AIKI_DEFAULT_PROFILE.id
          && profile.id !== WATERMANCER_SENSORY_PROFILE.id)
        .map(profile => ({
          value: `profile:${profile.id}`,
          label: profile.name
            .replace(/^Empirical Water — /, '')
            .replace(/ ionic profile$/, ''),
        })),
    },
    {
      label: 'Watering Hole · Filter',
      accent: 'amber',
      options: [
        ...externalRecipes
          .filter(recipe => recipe.method === 'Filter')
          .map(recipe => ({ value: `external:${recipe.id}`, label: recipe.name })),
        ...wateringHoleWaterRecipes.map(recipe => ({
          value: `watering-hole:${recipe.id}`,
          label: recipe.name,
        })),
      ],
    },
    {
      label: 'Watering Hole · Tap-water proxy',
      accent: 'amber',
      options: externalRecipes
        .filter(recipe => recipe.method.includes('tap-water'))
        .map(recipe => ({ value: `external:${recipe.id}`, label: recipe.name })),
    },
    {
      ...lotusRecipePickerGroup(),
      options: lotusRecipes.map(recipe => ({
        value: `lotus:${recipe.id}`,
        label: recipe.name,
        flair: 'lotus' as const,
      })),
    },
    {
      label: 'Watering Hole · Espresso',
      accent: 'amber',
      options: externalRecipes
        .filter(recipe => recipe.method === 'Espresso')
        .map(recipe => ({ value: `external:${recipe.id}`, label: recipe.name })),
    },
  ], [
    externalRecipes,
    lotusRecipes,
    profiles,
    wateringHoleWaterRecipes,
  ]);
  const targetSourcePickerGroups = useMemo<RecipePickerGroup[]>(() => [
    ...savedTargetSourcePickerGroups,
    ...builtInTargetSourcePickerGroups,
  ], [builtInTargetSourcePickerGroups, savedTargetSourcePickerGroups]);

  return (
    <div className="app-card app-panel-surface bg-slate-800/70 backdrop-blur rounded-2xl shadow-xl border border-indigo-400/30 overflow-hidden">
      {/* Header */}
      <div className="app-section-header border-b border-indigo-400/15 text-slate-300">
        <div className="flex flex-col items-stretch gap-2 px-4 py-3 sm:px-6">
          <div className="flex w-full min-w-0 flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-indigo-300" aria-hidden="true" />
              <h2 className="text-sm font-semibold uppercase tracking-wider">Set your target water</h2>
            </div>
            <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
              {selectedTargetSourceUrl && (
                <a
                  href={selectedTargetSourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open source page for ${selectedTargetSourceName}`}
                  title={`Open source page for ${selectedTargetSourceName}`}
                  className="flex h-5 w-5 items-center justify-center rounded-full border border-indigo-300/35 bg-indigo-500/15 text-[10px] font-bold leading-none text-indigo-100 transition hover:border-indigo-200/70 hover:bg-indigo-500/30 hover:text-white"
                >
                  ?
                </a>
              )}
              <MineralRecipePicker
                value={currentDropdownValue}
                placeholder="Choose a recipe"
                groups={targetSourcePickerGroups}
                onChange={handleDropdownChange}
                sortMode={profileSortMode}
                sortableValues={savedProfileValues}
                onSortModeChange={onProfileSortModeChange}
              />
            </div>
          </div>
          {selectedSignatureRecipe && onOpenSignatureConcentrate && (
            <div className="w-full">
              <SignatureRecipeAbout recipe={selectedSignatureRecipe} onOpenConcentrate={onOpenSignatureConcentrate} />
            </div>
          )}
          {editing && (selectedSavedProfile || selectedSavedRecipe) && namingMode !== 'new' && (
            <div className="w-full max-w-md">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="watermancer-profile-rename"
                    className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-indigo-100/80"
                  >
                    {selectedSavedProfile ? 'Profile name' : 'Recipe name'}
                  </label>
                  <input
                    id="watermancer-profile-rename"
                    data-testid="watermancer-profile-rename-input"
                    type="text"
                    value={draftProfileName}
                    onChange={event => {
                      setDraftProfileName(event.target.value);
                      setRecipeRenameMessage('');
                    }}
                    aria-invalid={!draftProfileName.trim()}
                    aria-describedby={!draftProfileName.trim() ? 'watermancer-profile-rename-error' : undefined}
                    className="w-full rounded-lg border border-slate-600/60 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 transition focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
                {selectedSavedRecipe && (
                  <button
                    type="button"
                    data-testid="watermancer-recipe-rename"
                    onClick={handleRenameSelectedRecipe}
                    disabled={!draftProfileName.trim()}
                    className="flex h-10 shrink-0 items-center justify-center rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-3 text-xs font-medium text-emerald-100 transition hover:border-emerald-300/60 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Rename recipe
                  </button>
                )}
              </div>
              {!draftProfileName.trim() && (
                <p
                  id="watermancer-profile-rename-error"
                  role="alert"
                  className="mt-1 text-xs text-rose-300"
                >
                  {selectedSavedProfile
                    ? 'Profile name cannot be empty.'
                    : 'Recipe name cannot be empty.'}
                </p>
              )}
              {selectedSavedRecipe && recipeRenameMessage && (
                <p role="status" className="mt-1 text-xs text-emerald-300">
                  {recipeRenameMessage}
                </p>
              )}
            </div>
          )}
          <div
            data-testid="watermancer-profile-toolbar"
            className="flex w-full flex-wrap items-center gap-1 rounded-xl border border-slate-700/60 bg-slate-950/25 p-1 md:flex-nowrap"
          >
            <div className="flex flex-wrap items-center gap-1 md:flex-nowrap">
              {!isEditingAny && !zeroProfileNamePromptOpen && !savingIons ? (
                <>
                  <button
                    type="button"
                    onClick={startZeroProfileCreation}
                    data-testid="watermancer-profile-new"
                    aria-label="Create a new zero-target profile"
                    title="Create a new profile with all ion targets set to zero"
                     className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-300/30 bg-emerald-500/10 px-2 py-1.5 text-xs font-semibold text-emerald-100 transition hover:border-emerald-200/60 hover:bg-emerald-500/20"
                  >
                    <span className="text-base leading-none" aria-hidden="true">+</span>
                    <span>New</span>
                  </button>
                  <button
                    type="button"
                    onClick={startSavingCurrent}
                    disabled={!hasIonsToSave}
                    data-testid="watermancer-profile-save"
                    aria-label="Save these ion values as a new profile"
                    title={finalReadingsAvailable ? 'Save the final mix as a new profile, with its waters and salts' : 'Save these targets as a new profile'}
                    className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-cyan-300/35 bg-cyan-500/10 px-2 py-1.5 text-xs font-semibold text-cyan-100 transition hover:border-cyan-200/60 hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save</span>
                  </button>
                  <button
                    type="button"
                    onClick={startEditing}
                    disabled={!hasTarget}
                    data-testid="watermancer-profile-edit"
                    aria-label="Edit Watermancer targets"
                    className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-600/70 bg-slate-800/55 px-2 py-1.5 text-xs text-slate-200 transition hover:border-indigo-300/40 hover:bg-indigo-500/10 hover:text-indigo-100 disabled:cursor-not-allowed disabled:opacity-40"
                    title={hasTarget ? 'Edit the current Watermancer targets' : 'Pick a target first'}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </>
              ) : isEditingAny ? (
                <>
               <button
                 type="button"
                  onClick={() => setNamingMode('new')}
                  data-testid="watermancer-profile-save-as-new"
                  aria-label="Start saving as a new Watermancer profile"
                   className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-600 px-2 py-1.5 text-[11px] text-white transition hover:bg-emerald-500"
               >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save as new</span>
               </button>
                 {canOverwrite && (
                   <button
                     type="button"
                     onClick={handleOverwrite}
                      data-testid="watermancer-profile-overwrite"
                      aria-label="Overwrite selected Watermancer profile"
                      disabled={!draftProfileName.trim()}
                      title="Replace the selected saved profile with these edited targets"
                      className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-indigo-400/40 bg-indigo-500/15 px-2 py-1.5 text-[11px] text-indigo-100 transition hover:border-indigo-300/60 hover:bg-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                   >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                     <span>Update</span>
                   </button>
                 )}
                 <button
                   type="button"
                   onClick={cancelEditing}
                    aria-label="Cancel target editing"
                     className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-600/60 bg-slate-700/50 px-2 py-1.5 text-[11px] text-slate-300 transition hover:bg-slate-700/80 hover:text-white"
                 >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                   <span>Cancel</span>
                 </button>
               </>
              ) : null}
           </div>
            <span className="mx-1 hidden h-6 w-px bg-slate-700 sm:block" aria-hidden="true" />
              <div className="flex flex-wrap items-center gap-1 md:flex-nowrap">
            <div className="relative z-40" ref={strengthPopoverRef}>
              <button
                type="button"
                data-testid="watermancer-strength-toggle"
                aria-label={`Target strength, ${strengthPercent} percent`}
                aria-expanded={strengthPopoverOpen}
                aria-controls="watermancer-strength-panel"
                aria-haspopup="dialog"
                onClick={() => setStrengthPopoverOpen(open => !open)}
                className="inline-flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-cyan-300/20 bg-cyan-950/15 px-2 py-1.5 text-[10px] font-semibold text-cyan-100 transition hover:border-cyan-200/45 hover:bg-cyan-300/10 focus:outline-none focus:ring-2 focus:ring-cyan-200/70"
              >
                <span className="hidden sm:inline">Strength</span>
                <span className="tabular-nums">{strengthPercent}%</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${strengthPopoverOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              {strengthPopoverOpen && (
                <div
                  id="watermancer-strength-panel"
                  role="dialog"
                  aria-label="Target strength"
                  className="absolute left-0 top-full mt-2 w-[min(18rem,calc(100vw-2rem))] rounded-xl border border-cyan-300/25 bg-slate-900 p-3 shadow-2xl shadow-black/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <label htmlFor="watermancer-strength-slider" className="text-xs font-semibold text-cyan-100">
                        Target strength
                      </label>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400">
                        Scale every ion target proportionally; selected waters and salts stay available to the matcher.
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <output
                        className="rounded-md border border-cyan-300/20 bg-slate-950/40 px-2 py-1 text-sm font-bold tabular-nums text-cyan-100"
                        htmlFor="watermancer-strength-slider"
                        data-testid="watermancer-strength-value"
                      >
                        {strengthPercent}%
                      </output>
                      <button
                        type="button"
                        aria-label="Close target strength"
                        onClick={() => setStrengthPopoverOpen(false)}
                        className="rounded-md p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-200/70"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <input
                    id="watermancer-strength-slider"
                    data-testid="watermancer-strength-slider"
                    type="range"
                    min="0"
                    max="200"
                    step="5"
                    value={strengthPercent}
                    onChange={event => onStrengthPercentChange(Number(event.currentTarget.value))}
                    aria-label="Watermancer target strength"
                    aria-valuetext={`${strengthPercent}% of selected ion targets`}
                    className="mt-2 block min-h-8 w-full cursor-pointer accent-cyan-300"
                  />
                  <div className="flex justify-between text-[9px] tabular-nums text-slate-500" aria-hidden="true">
                    <span>0%</span>
                    <span>100% baseline</span>
                    <span>200%</span>
                  </div>
                </div>
              )}
            </div>
           <button
             type="button"
             onClick={() => importRecipeInputRef.current?.click()}
             data-testid="watermancer-import-recipe"
                className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-600/70 bg-slate-800/55 px-2 py-1.5 text-xs text-slate-300 transition hover:border-slate-500 hover:bg-slate-700/70 hover:text-white"
              aria-label="Import water profile"
             title="Import any recipe: card, photo, screenshot or text"
           >
             <Import className="h-3.5 w-3.5" aria-hidden="true" />
             <span className="hidden sm:inline">Import</span>
           </button>
           <button
             type="button"
             onClick={onShareRecipe}
               className={`flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap text-xs rounded-lg px-2 py-1.5 transition ${
               shareStatus === 'error'
                 ? 'text-rose-200 bg-rose-500/10 border border-rose-400/40 hover:border-rose-300/60 hover:bg-rose-500/20'
                 : shareStatus !== 'idle'
                   ? 'text-emerald-200 bg-emerald-500/10 border border-emerald-400/40'
                    : 'text-slate-300 hover:text-white bg-slate-800/55 hover:bg-slate-700/70 border border-slate-600/70 hover:border-slate-500'
             }`}
              aria-label={shareStatus === 'downloaded' ? 'Profile downloaded' : shareStatus === 'error' ? 'Profile download failed' : 'Download current profile'}
             aria-live="polite"
             title="Download the current profile"
           >
             <Download className="h-3.5 w-3.5" aria-hidden="true" />
             <span className="hidden sm:inline">
               {shareStatus === 'downloaded'
                 ? 'Profile downloaded'
                 : shareStatus === 'error'
                   ? 'Download failed'
                    : 'Download'}
             </span>
           </button>
           {hasSaltRecipeTargets && (
             <button
               type="button"
               onClick={onSendRecipeToConcentrate}
                  className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-600/70 bg-slate-800/55 px-2 py-1.5 text-xs text-slate-300 transition hover:border-slate-500 hover:bg-slate-700/70 hover:text-white"
                aria-label="Use current profile in Concentrate"
               title="Open this recipe in the Concentrate workspace"
             >
               <FlaskConical className="h-3.5 w-3.5" />
               <span className="hidden sm:inline">Use in Concentrate</span>
             </button>
           )}
           <input
             ref={importRecipeInputRef}
             type="file"
              accept={RECIPE_IMPORT_ACCEPT}
             className="hidden"
             onChange={event => {
               const file = event.target.files?.[0];
               if (file) onImportRecipeFile(file);
               event.target.value = '';
             }}
           />
            </div>
            {/* Delete and Reset sit apart, at the end (owner, 2026-12-27). */}
            <div className="flex flex-wrap items-center gap-1 md:ml-auto md:flex-nowrap">
              {!zeroProfileNamePromptOpen && !savingIons && (selectedSavedProfile || selectedSavedRecipe) && (
                <button
                  type="button"
                  onClick={selectedSavedProfile ? handleDeleteSelectedProfile : handleDeleteSelectedRecipe}
                   className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-rose-400/25 bg-transparent px-2 py-1.5 text-xs text-rose-200 transition hover:border-rose-300/50 hover:bg-rose-500/10 hover:text-rose-100"
                  aria-label={`Delete ${selectedSavedProfile ? 'saved profile' : 'saved recipe'} ${selectedSavedProfile?.name ?? selectedSavedRecipe?.name ?? ''}`}
                  title={selectedSavedProfile ? 'Delete this saved profile' : 'Delete this saved recipe'}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              )}
           <button
             type="button"
             onClick={onReset}
                className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-600/70 bg-slate-800/55 px-2 py-1.5 text-xs text-slate-300 transition hover:border-slate-500 hover:bg-slate-700/70 hover:text-white"
              aria-label="Reset Watermancer inputs"
             title="Reset all inputs to defaults"
           >
             <RotateCcw className="h-3.5 w-3.5" />
             <span className="hidden sm:inline">Reset</span>
           </button>
            </div>
          </div>
          {onTasteFeedback && !nameForm && !isEditingAny && (selectedSavedProfile || selectedSavedRecipe) && (
            <SubmitRecipeStrip onClick={onTasteFeedback} />
          )}
          {nameForm && (
            <form
              data-testid={{ zero: 'watermancer-new-profile-form', current: 'watermancer-save-current-form', draft: 'watermancer-save-as-new-form' }[nameForm]}
              onSubmit={event => {
                event.preventDefault();
                if (nameForm === 'zero') handleCreateZeroProfile();
                else if (nameForm === 'current') handleSaveCurrent();
                else handleSaveAsNew();
              }}
              className="w-full basis-full flex flex-col gap-3 rounded-xl border border-emerald-300/20 bg-slate-950/25 p-3 sm:flex-row sm:items-end sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <label
                  htmlFor={nameForm === 'zero' ? 'watermancer-zero-profile-name' : 'watermancer-profile-name'}
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-emerald-100/80"
                >
                  {zeroProfileNamePromptOpen ? 'New zero-target profile' : 'Save as new profile'}
                </label>
                <input
                  id={nameForm === 'zero' ? 'watermancer-zero-profile-name' : 'watermancer-profile-name'}
                  data-testid={{ zero: 'watermancer-new-profile-name', current: 'watermancer-save-current-name', draft: 'watermancer-profile-name' }[nameForm]}
                  type="text"
                  value={newName}
                  onChange={event => setNewName(event.target.value)}
                  placeholder={zeroProfileNamePromptOpen ? 'Name your zero-target profile' : 'Name your profile'}
                  autoFocus
                  onFocus={nameForm === 'current' ? event => event.currentTarget.select() : undefined}
                  aria-describedby={nameForm === 'current' && savingIons?.sameAs ? 'watermancer-save-same-note' : undefined}
                  className="w-full rounded-lg border border-slate-600/60 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 transition focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  onKeyDown={event => {
                    if (event.key === 'Escape') {
                      if (nameForm === 'zero') cancelZeroProfileCreation();
                      else if (nameForm === 'current') setSavingIons(null);
                      else cancelEditing();
                    }
                  }}
                />
                {nameForm === 'current' && savingIons?.sameAs && (
                  <p id="watermancer-save-same-note" className="mt-1 text-xs text-amber-200">Same ions as “{savingIons.sameAs}”.</p>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {nameForm === 'current' && selectedSavedProfile && finalReadingsDifferFromSelectedProfile && (
                  <button
                    type="button"
                    onClick={handleOverwriteWithFinalReadings}
                    data-testid="watermancer-profile-overwrite-final"
                    aria-label={`Update ${selectedSavedProfile.name} with the final readings`}
                    title="Replace this profile’s saved targets and finished readings with the current final ion readings"
                    className="flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-cyan-300/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/25"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    Update “{selectedSavedProfile.name}”
                  </button>
                )}
                <button
                  type="submit"
                  data-testid={{ zero: 'watermancer-new-profile-create', current: 'watermancer-save-current-confirm', draft: 'watermancer-profile-save-as-new-confirm' }[nameForm]}
                  disabled={!newName.trim()}
                  aria-label={zeroProfileNamePromptOpen ? 'Create zero-target profile' : 'Save as new Watermancer profile'}
                  className="flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {{ zero: 'Create profile', current: selectedSavedProfile && finalReadingsDifferFromSelectedProfile ? 'Save as new' : 'Save', draft: 'Save as new' }[nameForm]}
                </button>
                <button
                  type="button"
                  onClick={{ zero: cancelZeroProfileCreation, current: () => setSavingIons(null), draft: cancelEditing }[nameForm]}
                  aria-label={{ zero: 'Cancel new profile', current: 'Cancel saving', draft: 'Cancel save as new' }[nameForm]}
                  className="flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-600/60 bg-slate-700/50 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-700/80 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
      <div className="border-b border-indigo-400/15 px-4 py-2 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={compareProfilesOpen}
            onClick={() => setCompareProfilesOpen(open => !open)}
            className={`flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
              compareProfilesOpen
                ? 'border-cyan-300/60 bg-cyan-400/15 text-cyan-100'
                : 'border-slate-600/70 bg-slate-900/35 text-slate-300 hover:border-cyan-300/45 hover:bg-cyan-500/10 hover:text-cyan-100'
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-md border border-current/30 bg-black/10 text-[10px]">↔</span>
            Compare profiles
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${compareProfilesOpen ? 'rotate-180' : ''}`} />
          </button>
           {SHOW_WATERMANCER_RATIO_CONTROLS && (
             <button
               type="button"
               onClick={onOpenIonRatios}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-cyan-300/25 bg-cyan-400/[0.06] px-3 py-2 text-xs font-semibold text-cyan-100 transition hover:border-cyan-200/60 hover:bg-cyan-400/[0.12] focus:outline-none focus:ring-2 focus:ring-cyan-200/70"
               aria-label="Set ion ratios"
             >
               <Scale className="h-4 w-4" aria-hidden="true" />
               Set ion ratios
             </button>
           )}
        </div>
       {compareProfilesOpen && (
         <div className="mt-3 rounded-xl border border-cyan-400/25 bg-cyan-950/15 p-3 sm:p-4">
           <div className="flex flex-wrap items-start justify-between gap-2">
             <div>
               <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-200/80">Profile comparison</div>
               <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                 Compare absolute targets and scale-normalized mineral balance side by side. Differences are calculated as <span className="font-semibold text-slate-300">Profile B − Profile A</span>.
               </p>
             </div>
             <span className="rounded-full border border-cyan-300/20 bg-cyan-300/[0.06] px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-200/70">
               Informational
             </span>
           </div>
           {comparisonProfiles.length >= 2 ? (
             <>
               <div className="mt-3 grid gap-2 md:grid-cols-2">
                 <div className="rounded-lg border border-slate-700/60 bg-slate-950/30 p-2.5">
                   <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Profile A</div>
                   <MineralRecipePicker
                     value={comparisonLeftId}
                     groups={comparisonPickerGroups}
                     onChange={setComparisonLeftId}
                     sortMode={profileSortMode}
                     sortableValues={savedProfileValues}
                     onSortModeChange={onProfileSortModeChange}
                   />
                 </div>
                 <div className="rounded-lg border border-slate-700/60 bg-slate-950/30 p-2.5">
                   <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Profile B</div>
                   <MineralRecipePicker
                     value={comparisonRightId}
                     groups={comparisonPickerGroups}
                     onChange={setComparisonRightId}
                     sortMode={profileSortMode}
                     sortableValues={savedProfileValues}
                     onSortModeChange={onProfileSortModeChange}
                   />
                 </div>
               </div>
               {comparisonLeft && comparisonRight && (
                 <div className="mt-3 space-y-3">
                   <div className="w-full overflow-hidden rounded-lg border border-slate-700/60 bg-slate-950/25">
                     <div className="border-b border-slate-700/60 bg-slate-900/45 px-3 py-2.5">
                       <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-200">Numerical difference</div>
                       <div className="mt-0.5 text-[10px] text-slate-500">Absolute target values in ppm.</div>
                     </div>
                     <div>
                         <div className="grid grid-cols-[minmax(7rem,1fr)_repeat(3,minmax(4.5rem,0.7fr))] border-b border-slate-700/60 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                           <span>Ion</span>
                           <span className="text-right">Profile A</span>
                           <span className="text-right">Profile B</span>
                           <span className="text-right">Difference</span>
                         </div>
                         <div className="divide-y divide-slate-800/80">
                           <div className="grid grid-cols-[minmax(7rem,1fr)_repeat(3,minmax(4.5rem,0.7fr))] items-center gap-2 bg-indigo-500/[0.06] px-3 py-2 text-[15px]">
                             <span className="font-semibold text-indigo-200">GH : KH ratio</span>
                             <span className="text-right tabular-nums text-slate-400">
                               {comparisonLeftGhKh === null ? '—' : `${comparisonLeftGhKh.toFixed(1)}:1`}
                             </span>
                             <span className="text-right tabular-nums text-slate-200">
                               {comparisonRightGhKh === null ? '—' : `${comparisonRightGhKh.toFixed(1)}:1`}
                             </span>
                             <span className={`text-right font-semibold tabular-nums ${
                               comparisonGhKhDifference === null || Math.abs(comparisonGhKhDifference) <= 0.05
                                 ? 'text-slate-500'
                                 : comparisonGhKhDifference > 0
                                   ? 'text-emerald-300'
                                   : 'text-amber-300'
                             }`}>
                               {comparisonGhKhDifference === null
                                 ? '—'
                                 : `${comparisonGhKhDifference > 0.05 ? '+' : ''}${comparisonGhKhDifference.toFixed(1)}`}
                             </span>
                           </div>
                           {ACTIVE_ION_IDS.map(id => {
                             const leftValue = Number(comparisonLeft.targets[id] ?? 0);
                             const rightValue = Number(comparisonRight.targets[id] ?? 0);
                             const difference = rightValue - leftValue;
                             const differenceTone = Math.abs(difference) <= 0.05
                               ? 'text-slate-500'
                               : difference > 0
                                 ? 'text-emerald-300'
                                 : 'text-amber-300';
                             return (
                               <div
                                 key={`absolute-${id}`}
                                 className="grid grid-cols-[minmax(7rem,1fr)_repeat(3,minmax(4.5rem,0.7fr))] items-center gap-2 px-3 py-2 text-[15px]"
                                 style={{ ...ionVisualStyle(id), boxShadow: 'inset 3px 0 0 var(--ion-border)' }}
                               >
                                 <span className="truncate font-semibold text-[color:var(--ion-fg)]" title={ION_MAP[id].formula}>{ION_MAP[id].name}</span>
                                 <span className="text-right tabular-nums text-slate-400">{leftValue.toFixed(1)} ppm</span>
                                 <span className="text-right tabular-nums text-slate-200">{rightValue.toFixed(1)} ppm</span>
                                 <span className={`text-right font-semibold tabular-nums ${differenceTone}`}>
                                   {difference > 0.05 ? '+' : ''}{difference.toFixed(1)} ppm
                                 </span>
                               </div>
                             );
                           })}
                         </div>
                     </div>
                   </div>

                   <div className="w-full overflow-hidden rounded-lg border border-cyan-400/25 bg-cyan-950/10">
                     <div className="flex items-center justify-between gap-3 border-b border-cyan-400/20 bg-cyan-500/[0.06] px-3 py-2.5">
                       <div>
                         <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-100">Relational balance</div>
                         <div className="mt-0.5 text-[10px] text-slate-500">Each ion as a share of that profile’s total ion load.</div>
                       </div>
                       <div className="shrink-0 text-right">
                         <div className="text-[8px] font-semibold uppercase tracking-wider text-cyan-200/60">Shape match</div>
                         <div className="text-lg font-semibold tabular-nums text-cyan-100">
                           {comparisonShapeMatch === null ? '—' : `${Math.round(comparisonShapeMatch * 100)}%`}
                         </div>
                       </div>
                     </div>
                     <div>
                         <div className="grid grid-cols-[minmax(7rem,1fr)_repeat(3,minmax(4.5rem,0.7fr))] border-b border-cyan-400/15 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                           <span>Ion</span>
                           <span className="text-right">Profile A</span>
                           <span className="text-right">Profile B</span>
                           <span className="text-right">Share shift</span>
                         </div>
                         <div className="divide-y divide-slate-800/80">
                           <div className="grid grid-cols-[minmax(7rem,1fr)_repeat(3,minmax(4.5rem,0.7fr))] items-center gap-2 bg-indigo-500/[0.06] px-3 py-2 text-[15px]">
                             <span className="font-semibold text-indigo-200">GH : KH ratio</span>
                             <span className="text-right tabular-nums text-slate-400">
                               {comparisonLeftGhKh === null ? '—' : `${comparisonLeftGhKh.toFixed(1)}:1`}
                             </span>
                             <span className="text-right tabular-nums text-slate-200">
                               {comparisonRightGhKh === null ? '—' : `${comparisonRightGhKh.toFixed(1)}:1`}
                             </span>
                             <span className={`text-right font-semibold tabular-nums ${
                               comparisonGhKhDifference === null || Math.abs(comparisonGhKhDifference) <= 0.05
                                 ? 'text-slate-500'
                                 : comparisonGhKhDifference > 0
                                   ? 'text-emerald-300'
                                   : 'text-amber-300'
                             }`}>
                               {comparisonGhKhDifference === null
                                 ? '—'
                                 : `${comparisonGhKhDifference > 0.05 ? '+' : ''}${comparisonGhKhDifference.toFixed(1)}`}
                             </span>
                           </div>
                           {ACTIVE_ION_IDS.map(id => {
                             const leftShare = comparisonLeftIonLoad > 0
                               ? (Number(comparisonLeft.targets[id] ?? 0) / comparisonLeftIonLoad) * 100
                               : null;
                             const rightShare = comparisonRightIonLoad > 0
                               ? (Number(comparisonRight.targets[id] ?? 0) / comparisonRightIonLoad) * 100
                               : null;
                             const shareDifference = leftShare !== null && rightShare !== null
                               ? rightShare - leftShare
                               : null;
                             const differenceTone = shareDifference === null || Math.abs(shareDifference) <= 0.1
                               ? 'text-slate-500'
                               : shareDifference > 0
                                 ? 'text-emerald-300'
                                 : 'text-amber-300';
                             return (
                               <div
                                 key={`relative-${id}`}
                                 className="grid grid-cols-[minmax(7rem,1fr)_repeat(3,minmax(4.5rem,0.7fr))] items-center gap-2 px-3 py-2 text-[15px]"
                                 style={{ ...ionVisualStyle(id), boxShadow: 'inset 3px 0 0 var(--ion-border)' }}
                               >
                                 <span className="truncate font-semibold text-[color:var(--ion-fg)]" title={ION_MAP[id].formula}>{ION_MAP[id].name}</span>
                                 <span className="text-right tabular-nums text-slate-400">{leftShare === null ? '—' : `${leftShare.toFixed(1)}%`}</span>
                                 <span className="text-right tabular-nums text-slate-200">{rightShare === null ? '—' : `${rightShare.toFixed(1)}%`}</span>
                                 <span className={`text-right font-semibold tabular-nums ${differenceTone}`}>
                                   {shareDifference === null
                                     ? '—'
                                     : `${shareDifference > 0.1 ? '+' : ''}${shareDifference.toFixed(1)} pp`}
                                 </span>
                               </div>
                             );
                           })}
                         </div>
                     </div>
                   </div>
                 </div>
               )}
             </>
           ) : (
             <p className="mt-3 rounded-lg border border-amber-400/20 bg-amber-500/[0.06] px-3 py-2 text-[11px] text-amber-100">
               Add at least two profiles to compare them.
             </p>
           )}
         </div>
       )}
     </div>
      {/* Ion cards */}
      <div className="app-card-body grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
         {ACTIVE_ION_IDS.map((id, idx) => {
          const ion = ION_MAP[id];
          const ppm = ions[id] ?? 0;
           const cardCanOpenEditor = !editing && !zeroProfileNamePromptOpen && !savingIons;
           const cardEditing = editing || editingIonId === id;
           const draftBaseTarget = cardEditing ? parseFloat(draftTargets[id] ?? '0') : 0;
          const target = cardEditing
             ? (Number.isFinite(draftBaseTarget) ? Math.max(draftBaseTarget, 0) : 0)
               * watermancerTargetStrengthMultiplier(strengthPercent)
             : (effectiveTargetIons[id] ?? 0);
          const gap = Math.max(target - ppm, 0);
          const aboveTarget = hasTarget && ppm > target + 0.05;
          const noTarget = !hasTarget && !cardEditing;
          const tooltipAbove = idx >= Math.ceil(ACTIVE_ION_IDS.length / 2);

          return (
              <div
              key={id}
                 className={`group/ion relative rounded-xl border px-3 py-2.5 transition sm:px-4 sm:py-3 ${noTarget ? 'border-slate-600/50 bg-slate-900/40' : aboveTarget ? 'border-amber-500/40 bg-amber-500/10' : 'border-emerald-500/40 bg-emerald-500/10'} ${cardCanOpenEditor ? 'cursor-pointer hover:border-indigo-300/60 hover:bg-indigo-500/10' : ''}`}
                 style={{ ...ionVisualStyle(id), boxShadow: 'inset 3px 0 0 var(--ion-border)' }}
                role={cardCanOpenEditor ? 'button' : undefined}
                tabIndex={cardCanOpenEditor ? 0 : -1}
                onClick={cardCanOpenEditor ? () => startIonEditing(id) : undefined}
                onKeyDown={cardCanOpenEditor ? event => {
                 if (event.key === 'Enter' || event.key === ' ') {
                   event.preventDefault();
                   startIonEditing(id);
                 }
               } : undefined}
                aria-label={cardCanOpenEditor ? `Edit ${ion.name} target` : undefined}
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <div className="min-w-0">
                  <div className="text-sm font-semibold leading-tight text-[color:var(--ion-fg)]" title={ion.name}>{ion.name}</div>
                  <div className="mt-0.5 text-[11px] font-medium leading-tight text-[color:var(--ion-fg)]/75">{ion.formula}</div>
                </div>
                <span className={`w-2.5 h-2.5 rounded-full ${noTarget ? 'bg-slate-600' : aboveTarget ? 'bg-amber-400' : 'bg-emerald-400'}`} />
              </div>
               <div className="flex items-baseline gap-2">
                 <span className="text-lg font-bold text-[color:var(--ion-fg)]">{ppm.toFixed(1)}</span>
                <span className="text-xs text-slate-400">ppm</span>
              </div>
               {cardEditing ? (
                <div className="mt-1.5">
                   <label className="text-[10px] text-slate-500 block mb-0.5">
                     {strengthPercent === 100 ? 'Ceiling' : 'Base ceiling (at 100%)'}
                   </label>
                  <StableNumberInput
                    value={draftTargets[id] ?? '0'}
                    onChange={e => updateDraft(id, e.target.value)}
                    min="0"
                    step="0.1"
                    aria-label={`${ion.name} target in ppm`}
                    data-testid={`watermancer-ion-target-${id}`}
                    className="w-full bg-slate-900/60 border border-indigo-500/40 rounded-lg px-2 py-1 text-sm text-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
              ) : noTarget ? (
                <div className="mt-0.5 text-xs text-slate-500" data-testid={`watermancer-ion-ceiling-${id}`}>No target</div>
              ) : (
                <>
                  <div
                    className={`text-xs ${aboveTarget ? 'text-amber-300' : 'text-emerald-300'} mt-0.5`}
                    data-testid={`watermancer-ion-ceiling-${id}`}
                  >
                    Ceiling: {target.toFixed(1)} ppm
                  </div>
                  <div className="mt-1 text-[10px] text-slate-500">
                    {gap > 0.05 ? `${gap.toFixed(1)} ppm still needed` : 'Target covered'}
                  </div>
                </>
              )}
              <span className={`pointer-events-none absolute left-0 w-56 z-10 rounded-lg bg-slate-900 border border-slate-600/60 px-3 py-2 text-xs text-slate-300 opacity-0 group-hover/ion:opacity-100 transition-opacity shadow-xl [@media(hover:none)]:hidden ${tooltipAbove ? 'bottom-full mb-2' : 'top-full mt-2'}`}>
                {renderIonTooltipText(ion.tasteNote)}
              </span>
            </div>
          );
        })}
        {(Object.keys(SUPPLEMENTAL_ION_MAP) as SupplementalIonId[]).map(id => {
          const supplemental = SUPPLEMENTAL_ION_MAP[id];
          const ppm = supplementalIons[id] ?? 0;
          const isSilica = id === 'silica';
          if (isSilica && !silicaTargetEnabled) return null;
          if (ppm <= 0 && !isSilica) return null;
          return (
            <div
              key={`supplemental-${id}`}
              data-testid={isSilica ? 'watermancer-silica-ion-card' : undefined}
              className={`group/ion relative rounded-xl border border-violet-400/40 bg-violet-500/10 px-3 py-2.5 sm:px-4 sm:py-3 ${isSilica ? 'col-span-2 sm:col-span-1' : ''}`}
            >
              <div className="mb-1 flex items-center justify-between">
                <span className="cursor-help text-sm font-medium text-slate-200">
                  {supplemental.name}
                </span>
                <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-bold text-violet-300">
                  {ppm.toFixed(1)}
                </span>
                <span className="text-xs text-slate-400">ppm</span>
              </div>
              <div className="mt-0.5 text-[10px] text-violet-200/70">
                {supplemental.formula}
              </div>
              <div className="mt-1 text-[10px] text-slate-500">
                {isSilica
                  ? silicaTargetEnabled ? 'Supplemental · target dosing' : 'Supplemental · manual dose'
                  : 'Supplemental component · display only'}
              </div>
              {isSilica && (
                <div className="mt-2 rounded-lg border border-violet-300/20 bg-slate-950/25 p-2" role="group" aria-label="Silica target">
                  {silicaTargetEnabled && (
                    editingSilicaTarget ? (
                      <div className="flex items-end gap-2">
                        <label className="min-w-0 flex-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                          Target (ppm)
                          <StableNumberInput
                            min="0"
                            step="0.1"
                            value={silicaTargetPpmInput}
                            onChange={event => onSilicaTargetPpmInputChange(event.target.value)}
                            aria-label="Silica target in ppm"
                            data-testid="watermancer-silica-target-input"
                            autoFocus
                            className="mt-1 w-full rounded-lg border border-violet-400/30 bg-slate-900/70 px-2 py-1.5 text-base font-semibold tabular-nums text-violet-100 outline-none focus:ring-2 focus:ring-violet-400/40"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setEditingSilicaTarget(false)}
                          data-testid="watermancer-silica-target-done"
                          className="flex h-9 shrink-0 items-center gap-1 rounded-lg border border-violet-300/30 bg-violet-500/10 px-2.5 text-[10px] font-semibold text-violet-100 transition hover:bg-violet-500/20"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Done
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">Silica target</div>
                          <div className="mt-0.5 flex items-baseline gap-1.5" data-testid="watermancer-silica-target-value">
                            <span className="text-lg font-bold tabular-nums text-violet-100">
                              {Number.isFinite(Number.parseFloat(silicaTargetPpmInput))
                                ? Number.parseFloat(silicaTargetPpmInput).toFixed(1)
                                : '0.0'}
                            </span>
                            <span className="text-xs text-slate-400">ppm</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingSilicaTarget(true)}
                          aria-label="Edit silica target"
                          data-testid="watermancer-silica-target-edit"
                          className="flex h-8 shrink-0 items-center gap-1 rounded-lg border border-violet-300/25 bg-violet-500/10 px-2 text-[10px] font-semibold text-violet-100 transition hover:border-violet-200/50 hover:bg-violet-500/20"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          Edit
                        </button>
                      </div>
                    )
                  )}
                </div>
              )}
              <span className="pointer-events-none absolute bottom-full left-0 z-10 mb-2 w-56 rounded-lg border border-slate-600/60 bg-slate-900 px-3 py-2 text-xs text-slate-300 opacity-0 shadow-xl transition-opacity group-hover/ion:opacity-100">
                {supplemental.note}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WatermancerIonReadingRow({
  id,
  actualIons,
  targetIons,
  activeProfile,
  matchingMode = 'target-values',
  compact = false,
  hasTarget = true,
}: {
  id: IonId;
  actualIons: Partial<Record<IonId, number>>;
  targetIons: Partial<Record<IonId, number>>;
  activeProfile: WaterProfile;
  matchingMode?: WatermancerMatchingMode;
  compact?: boolean;
  hasTarget?: boolean;
}) {
  const ion = ION_MAP[id];
  const actual = actualIons[id] ?? 0;
  const target = Math.max(targetIons[id] ?? 0, 0);
  const tolerance = 0.05;
  const overshoot = !hasTarget ? false : target > 0
    ? actual > target + tolerance
    : actual > tolerance;
  const covered = target > 0 && actual >= target - tolerance;
  const percentage = target > 0 ? Math.min((actual / target) * 100, 100) : 0;
  const coveragePercent = target > 0 ? (actual / target) * 100 : null;
  const coverageLabel = coveragePercent === null
    ? '—'
    : `${Math.round(coveragePercent).toLocaleString()}%`;
  const profileRange = activeProfile.ranges[id];
  const profileGreenMax = profileRange.greenMax;
  const profileYellowPercent = profileGreenMax > 0
    ? (profileRange.yellowMax / profileGreenMax) * 100
    : 100;
  const profilePercent = profileGreenMax > 0
    ? (actual / profileGreenMax) * 100
    : 0;
  const profileScalePercent = Math.max(100, profileYellowPercent, profilePercent);
  const profileFillPercent = profileScalePercent > 0
    ? Math.min((profilePercent / profileScalePercent) * 100, 100)
    : 0;
  const profileGreenMarkerPercent = profileScalePercent > 0
    ? Math.min((100 / profileScalePercent) * 100, 100)
    : 100;
  const profileYellowMarkerPercent = profileScalePercent > 0
    ? Math.min((profileYellowPercent / profileScalePercent) * 100, 100)
    : 100;
  const rowGridClass = compact
    ? 'grid-cols-[6rem_minmax(0,1fr)_9rem] sm:grid-cols-[7rem_minmax(0,1fr)_10rem]'
    : 'grid-cols-[5.5rem_minmax(0,1fr)_5.5rem] sm:grid-cols-[6rem_minmax(0,1fr)_6.5rem]';
  const barHeightClass = compact ? 'h-3' : 'h-4';
  const valueColor = overshoot
    ? 'text-rose-300'
    : covered
      ? 'text-emerald-300'
      : actual > 0
        ? 'text-cyan-300'
        : 'text-slate-500';
  const status = !hasTarget
    ? `${formatLiveIonPpm(actual)} ppm`
    : target <= 0
    ? matchingMode === 'ratios'
      ? actual > tolerance ? 'above zero ceiling' : 'zero floor protected'
      : actual > tolerance ? 'above target' : 'no target set'
    : overshoot
      ? matchingMode === 'ratios'
        ? `${formatLiveIonPpm(actual - target)} ppm above minimum`
        : `${formatLiveIonPpm(actual - target)} ppm above target`
      : covered
        ? `${formatLiveIonPpm(actual)} ppm — ${matchingMode === 'ratios' ? 'minimum reached' : 'target reached'}`
        : `${formatLiveIonPpm(actual)} ppm of ${formatLiveIonPpm(target)} ppm ${matchingMode === 'ratios' ? 'minimum covered' : 'covered'}`;

  return (
    <div
      data-watermancer-ion-row={id}
      className={`grid ${rowGridClass} items-center gap-x-3 gap-y-1`}
      style={ionVisualStyle(id)}
    >
      <span className="truncate text-xs font-semibold text-[color:var(--ion-fg)]" title={ion.name}>{ion.formula}</span>
      <div className="min-w-0">
        <div
          className="group/profile-result-bar relative min-w-0 cursor-help outline-none"
          tabIndex={0}
          role="img"
          aria-label={coveragePercent === null
              ? `${ion.name} (${ion.formula}): ${matchingMode === 'ratios' ? 'zero floor' : 'no target set'}; hover to compare with ${activeProfile.name} range`
              : `${ion.name} (${ion.formula}): ${coverageLabel} of ${matchingMode === 'ratios' ? 'minimum' : 'target'}; hover to compare with ${activeProfile.name} range`}
          title={`Hover to compare ${ion.name} with ${activeProfile.name} range`}
        >
          <div className={`relative ${barHeightClass} overflow-hidden rounded-full bg-slate-700/70 transition-opacity group-hover/profile-result-bar:hidden group-focus/profile-result-bar:hidden`}>
            <div
              className="h-full origin-left rounded-full transition-transform duration-150 ease-out will-change-transform"
              style={{ width: '100%', transform: `scaleX(${percentage / 100})`, backgroundColor: 'var(--ion-bar)', boxShadow: '0 0 10px var(--ion-shadow)' }}
            />
            <span className={`absolute inset-0 flex items-center justify-center text-[9px] font-semibold tabular-nums leading-none ${
              covered || overshoot ? 'text-slate-950/80' : 'text-slate-300'
            }`}>
              {coverageLabel}
            </span>
          </div>
          <div
            className={`relative hidden ${barHeightClass} overflow-hidden rounded-full bg-slate-700/70 ring-1 ring-indigo-300/20 group-hover/profile-result-bar:block group-focus/profile-result-bar:block`}
            aria-hidden="true"
          >
            <div
              className="relative h-full origin-left rounded-full transition-transform duration-150 ease-out will-change-transform"
              style={{ width: '100%', transform: `scaleX(${profileFillPercent / 100})`, backgroundColor: 'var(--ion-bar)' }}
            />
            <div
              className="absolute inset-y-0 w-[2px] bg-emerald-100 shadow-[0_0_7px_1px_rgba(167,243,208,0.95)]"
              style={{ left: `${profileGreenMarkerPercent}%` }}
            />
            <div
              className="absolute inset-y-0 w-[2px] bg-rose-200 shadow-[0_0_7px_1px_rgba(253,164,175,0.95)]"
              style={{ left: `${profileYellowMarkerPercent}%` }}
            />
            <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold tabular-nums text-slate-950">
              {Math.round(profilePercent)}%
            </span>
          </div>
        </div>
        <div className={`mt-1 truncate text-[10px] ${valueColor}`}>
          {status}
        </div>
      </div>
      <span className={`whitespace-nowrap text-right ${compact ? 'text-sm' : 'text-xs'} font-semibold tabular-nums text-slate-100`}>
        {formatLiveIonPpm(actual)}
        <span className="font-normal text-slate-500"> / {formatLiveIonPpm(target)}</span>
      </span>
    </div>
  );
}

export type { RatioSwapKey } from './compactDockReadings';
import type { RatioSwapKey } from './compactDockReadings';
import { RECIPE_IMPORT_ACCEPT } from './recipeImport';

export function WatermancerIonCoverageBars({
  actualIons,
  supplementalIons,
  silicaTargetEnabled,
  silicaTargetPpmInput,
  targetIons,
  targetMetricValues,
  finalMetricValues,
  matchingMode,
  ratioEvaluation,
  targetLabel,
  activeProfile,
  spotlightIonIds,
  feedbackEnabled,
  followEnabled,
  readingsView,
  compactFollowEnabled,
  onToggleCompactFollow,
  onChangeReadingsView,
  compactBreakdownExpanded,
  onToggleCompactBreakdown,
  dockPosition,
  onDockPositionChange,
  onToggleFeedback,
  onToggleFollow,
  swappedRatios,
  onSwapRatio,
  onOpenRecipeSteps,
  hasTarget = true,
}: {
  actualIons: Partial<Record<IonId, number>>;
  supplementalIons: Partial<Record<SupplementalIonId, number>>;
  silicaTargetEnabled: boolean;
  silicaTargetPpmInput: string;
  targetIons: Partial<Record<IonId, number>>;
  targetMetricValues: WatermancerMetricValues;
  finalMetricValues: WatermancerMetricValues;
  matchingMode: WatermancerMatchingMode;
  ratioEvaluation: WatermancerRatioEvaluation | null;
  targetLabel: string;
  activeProfile: WaterProfile;
  spotlightIonIds: IonId[];
  feedbackEnabled: boolean;
  followEnabled: boolean;
  readingsView: 'compact' | 'classic';
  compactFollowEnabled: boolean;
  onToggleCompactFollow: () => void;
  onChangeReadingsView: (view: 'compact' | 'classic') => void;
  compactBreakdownExpanded: boolean;
  onToggleCompactBreakdown: () => void;
  dockPosition: 'center' | 'left' | 'right';
  onDockPositionChange: (position: 'center' | 'left' | 'right') => void;
  onToggleFeedback: () => void;
  onToggleFollow: () => void;
  swappedRatios: Record<RatioSwapKey, boolean>;
  onSwapRatio: (key: RatioSwapKey) => void;
  onOpenRecipeSteps?: () => void;
  /** False until a target is picked. */
  hasTarget?: boolean;
}) {
  const followPositionClass = dockPosition === 'left'
    ? 'fixed inset-x-3 top-3 sm:left-3 sm:right-auto sm:w-[calc(100%-3rem)] sm:max-w-xl sm:translate-x-0'
    : dockPosition === 'right'
      ? 'fixed inset-x-3 top-3 sm:left-auto sm:right-3 sm:w-[calc(100%-3rem)] sm:max-w-xl sm:translate-x-0'
      : 'fixed inset-x-3 bottom-3 top-auto sm:left-1/2 sm:right-auto sm:w-[calc(100%-3rem)] sm:max-w-5xl sm:-translate-x-1/2';
  const positionClass = followEnabled ? followPositionClass : 'relative';
  const followHeightClass = followEnabled && dockPosition === 'center'
    ? 'max-h-[42vh] sm:max-h-[min(56vh,34rem)]'
    : '';
  const visibleIonIds = ACTIVE_ION_IDS.filter(id => (
    id !== 'citrates' || (actualIons[id] ?? 0) > 0
  ));
  const completeActualIons = completeIonTotals(actualIons);
  const hasModeledIons = hasModeledWatermancerIons(completeActualIons);
  const [metricSource, setMetricSource] = useState<WatermancerMetricSource>(
    hasModeledIons ? 'final-mixture' : 'targets',
  );
  const [ionRelationshipView, setIonRelationshipView] = useState<'combined' | 'pairwise'>('combined');
  const customRatioCitrateAvailable = (actualIons.citrates ?? 0) > 0;
  const { pair: customIonRatioPair, cycleSide: cycleCustomIonRatioSide } = useCustomIonRatioPair(customRatioCitrateAvailable);
  const previousHasModeledIonsRef = useRef(hasModeledIons);
  useEffect(() => {
    if (previousHasModeledIonsRef.current === hasModeledIons) return;
    previousHasModeledIonsRef.current = hasModeledIons;
    setMetricSource(hasModeledIons ? 'final-mixture' : 'targets');
  }, [hasModeledIons]);
  const activeMetricSource = hasModeledIons ? metricSource : 'targets';
  const ratioIons = hasModeledIons
    ? completeActualIons
    : completeIonTotals(targetIons);
  // The classic card lays these out itself; the compact dock shares its ratios with the Mixer.
  const gh = computeGH(ratioIons);
  const kh = computeKH(ratioIons);
  const ghKhFirst = swappedRatios['gh-kh'] ? kh : gh;
  const ghKhSecond = swappedRatios['gh-kh'] ? gh : kh;
  const ghKhRatio = ghKhSecond > 0 && Number.isFinite(ghKhFirst / ghKhSecond)
    ? `${(ghKhFirst / ghKhSecond).toFixed(1)}:1`
    : '—';
  const monovalentTotal = (ratioIons.sodium ?? 0) + (ratioIons.potassium ?? 0);
  const divalentTotal = (ratioIons.magnesium ?? 0) + (ratioIons.calcium ?? 0);
  const monovalentPercentValue = divalentTotal > 0 && Number.isFinite(monovalentTotal / divalentTotal)
    ? (monovalentTotal / divalentTotal) * 100
    : null;
  const monovalentPercent = monovalentPercentValue == null
    ? '—'
    : `${monovalentPercentValue.toFixed(1)}%`;
  const ratioSummaries = [
    { first: 'magnesium' as const, second: 'calcium' as const, label: 'Mg:Ca' },
    { first: 'chloride' as const, second: 'sulfate' as const, label: 'Cl:SO₄' },
  ].map(({ first, second, label }, index) => {
    const key = (['mg-ca', 'cl-so4'] as const)[index];
    const displayedFirst = swappedRatios[key] ? second : first;
    const displayedSecond = swappedRatios[key] ? first : second;
    const firstValue = ratioIons[displayedFirst] ?? 0;
    const secondValue = ratioIons[displayedSecond] ?? 0;
    return {
      first: displayedFirst,
      second: displayedSecond,
      key,
      label: swappedRatios[key]
        ? `${ION_MAP[second].formula}:${ION_MAP[first].formula}`
        : label,
      ratio: secondValue > 0 && Number.isFinite(firstValue / secondValue)
        ? `${(firstValue / secondValue).toFixed(1)}:1`
        : '—',
      total: firstValue + secondValue,
    };
  });
  const dockRatios = compactDockRatioReadings(ratioIons, swappedRatios);
  return (
    <>
      <div className="mb-2 flex items-center justify-end">
        <div className="inline-flex items-center gap-0.5 rounded-lg border border-cyan-300/15 bg-slate-950/40 p-0.5" role="group" aria-label="Ion readings display">
          {([
            ['compact', 'Compact'],
            ['classic', 'Classic'],
          ] as const).map(([view, label]) => (
            <button
              key={view}
              type="button"
              onClick={() => onChangeReadingsView(view)}
              aria-pressed={readingsView === view}
              className={`min-h-9 rounded-md px-3 text-[11px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cyan-200 ${
                readingsView === view
                  ? 'bg-cyan-500/20 text-cyan-100'
                  : 'text-slate-400 hover:bg-cyan-500/10 hover:text-cyan-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {readingsView === 'compact' && (
        <WatermancerCompactReadings
          actualIons={actualIons}
          targetIons={targetIons}
          targetMetrics={targetMetricValues}
          finalMetrics={finalMetricValues}
          metricSource={activeMetricSource}
          onMetricSourceChange={setMetricSource}
          targetLabel={targetLabel}
          previewRatios={!hasModeledIons}
          followEnabled={compactFollowEnabled}
          onToggleFollow={onToggleCompactFollow}
          ratios={dockRatios.ratios}
          monovalentRatio={dockRatios.monovalentRatio}
          ionRelationshipView={ionRelationshipView}
          onIonRelationshipViewChange={setIonRelationshipView}
          customIonRatioPair={customIonRatioPair}
          customIonRatioValues={ratioIons}
          onCycleCustomIonRatioSide={cycleCustomIonRatioSide}
          pairwiseIonRatios={dockRatios.pairwiseIonRatios}
          onSwapRatio={onSwapRatio}
          expanded={compactBreakdownExpanded}
          onToggleExpanded={onToggleCompactBreakdown}
          onOpenRecipeSteps={onOpenRecipeSteps}
          hasTarget={hasTarget}
        />
      )}
      {(readingsView === 'classic' || compactBreakdownExpanded) && (
      <div
        id={readingsView === 'compact' ? 'watermancer-ion-breakdown' : undefined}
        className={`${positionClass} ${followHeightClass} app-card z-50 flex flex-col overflow-hidden rounded-2xl border border-cyan-400/25 bg-slate-900/95 shadow-2xl shadow-slate-950/40 backdrop-blur-md transition-[width,max-height] duration-200`}
      >
      {readingsView === 'classic' && <div className="app-section-header flex shrink-0 items-center justify-between gap-3 border-b border-cyan-400/15 bg-gradient-to-r from-cyan-500/10 via-indigo-500/10 to-transparent px-4 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-100">Current ion readings</h2>
             <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                {hasModeledIons
                  ? 'Final mineral contribution from the current waters and salt doses.'
                  : 'Preview ratios use the selected ion targets until you add water or salts.'}
            </p>
          </div>
          <span className="text-right text-[10px] uppercase tracking-wider text-slate-500">
            {targetLabel} ion targets
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleFeedback}
            disabled={followEnabled}
            aria-pressed={feedbackEnabled}
            aria-label={feedbackEnabled ? 'Disable updated ion feedback' : 'Enable updated ion feedback'}
            title={followEnabled
              ? 'Follow screen temporarily turns feedback off'
              : 'Show a temporary tray after ion adjustments'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold transition ${
              feedbackEnabled
                ? 'border-cyan-300/40 bg-cyan-500/15 text-cyan-100 hover:border-cyan-200/65 hover:bg-cyan-500/25'
                : 'border-slate-700/70 bg-slate-950/30 text-slate-500 hover:border-cyan-300/40 hover:bg-cyan-500/10 hover:text-cyan-200'
            } disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Feedback {feedbackEnabled ? 'on' : 'off'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleFollow}
            aria-pressed={followEnabled}
            aria-label={followEnabled ? 'Stop following the ion readings card while scrolling' : 'Keep the ion readings card visible while scrolling'}
            title={followEnabled ? 'Stop following while scrolling' : 'Keep visible while scrolling'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold transition ${
              followEnabled
                ? 'border-emerald-300/40 bg-emerald-500/15 text-emerald-100 hover:border-emerald-300/65 hover:bg-emerald-500/20'
                : 'border-cyan-300/25 bg-slate-950/30 text-cyan-100 hover:border-cyan-300/55 hover:bg-cyan-500/10'
            }`}
          >
            {followEnabled ? <PinOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Pin className="h-3.5 w-3.5" aria-hidden="true" />}
            <span className="hidden sm:inline">{followEnabled ? 'Following' : 'Follow'}</span>
          </button>
          {followEnabled && (
            <div className="flex items-center gap-1 rounded-lg border border-cyan-300/15 bg-slate-950/25 p-0.5" role="group" aria-label="Follow screen position">
              {([
                ['left', 'Left'],
                ['center', 'Center'],
                ['right', 'Right'],
              ] as const).map(([position, label]) => (
                <button
                  key={position}
                  type="button"
                  onClick={() => onDockPositionChange(position)}
                  aria-pressed={dockPosition === position}
                  className={`rounded-md px-1.5 py-1 text-[9px] font-semibold transition ${
                    dockPosition === position
                      ? 'bg-cyan-500/20 text-cyan-100'
                      : 'text-slate-500 hover:bg-cyan-500/10 hover:text-cyan-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <span className="rounded-full border border-cyan-300/20 bg-cyan-500/10 px-2 py-1 text-[9px] font-semibold uppercase tracking-wider text-cyan-200/70">
            Live
          </span>
        </div>
      </div>}
         <div className={`app-card-body min-h-0 flex-1 space-y-3 ${followEnabled ? 'overflow-y-auto overscroll-contain' : ''}`}>
        {visibleIonIds.map(id => (
          <WatermancerIonReadingRow
            key={id}
            id={id}
            actualIons={actualIons}
            targetIons={targetIons}
            activeProfile={activeProfile}
             matchingMode={matchingMode}
            hasTarget={hasTarget}
          />
        ))}
         <WatermancerBicarbonateEquivalent ions={actualIons} />
        {matchingMode === 'ratios' && ratioEvaluation && (
          <div className="space-y-2 rounded-xl border border-indigo-300/20 bg-indigo-500/5 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-200">Desired relationships</div>
                <div className="mt-1 text-[10px] text-slate-500">Positive ion targets are minimum floors in Ratios mode.</div>
              </div>
              <div className="flex items-center gap-2 text-[10px] tabular-nums">
                <span className="text-slate-500">Modeled mineral load</span>
                <span className="font-semibold text-indigo-200">{ratioEvaluation.modeledMineralLoad.toFixed(1)} mg/L</span>
              </div>
            </div>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {ratioEvaluation.relationships.map(relationship => {
                const statusClass = relationship.status === 'on-ratio'
                  ? 'text-emerald-300 border-emerald-300/25 bg-emerald-500/10'
                  : relationship.status === 'close'
                    ? 'text-amber-200 border-amber-300/25 bg-amber-500/10'
                    : relationship.status === 'drifting'
                      ? 'text-rose-300 border-rose-300/25 bg-rose-500/10'
                      : 'text-slate-400 border-slate-600/40 bg-slate-800/40';
                const displayRatio = (value: number | null) => value === null ? '—' : `${value.toFixed(1)}:1`;
                return (
                  <div key={relationship.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-700/40 bg-slate-950/20 px-2.5 py-2">
                    <div className="min-w-0">
                      <div className="truncate text-[10px] font-semibold text-slate-200">{relationship.label}</div>
                      <div className="mt-0.5 text-[10px] text-slate-500">
                        desired {displayRatio(relationship.desiredRatio)} · actual {displayRatio(relationship.actualRatio)}
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${statusClass}`}>
                      {relationship.status === 'on-ratio' ? 'On ratio' : relationship.status}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className={`flex flex-wrap items-center justify-between gap-2 border-t border-indigo-300/15 pt-2 text-[10px] ${
              ratioEvaluation.positiveFloorSatisfied && ratioEvaluation.zeroTargetProtectionSatisfied
                ? 'text-emerald-300'
                : 'text-amber-200'
            }`}>
              <span>
                {ratioEvaluation.positiveFloorSatisfied
                  ? 'All positive ion minimums reached'
                  : `${ratioEvaluation.floorDeficitTotal.toFixed(1)} ppm of positive-ion floors remain`}
                {ratioEvaluation.zeroTargetProtectionSatisfied
                  ? ' · Zero-target ions protected'
                  : ` · ${ratioEvaluation.zeroTargetViolations.length} zero-target ceiling violation${ratioEvaluation.zeroTargetViolations.length === 1 ? '' : 's'}`}
              </span>
              <span className="tabular-nums">ratio error {ratioEvaluation.aggregateRatioError.toFixed(2)}</span>
            </div>
          </div>
        )}
       {(Object.keys(SUPPLEMENTAL_ION_MAP) as SupplementalIonId[]).map(id => {
         const supplemental = SUPPLEMENTAL_ION_MAP[id];
         const ppm = supplementalIons[id] ?? 0;
          const silicaHasTarget = id === 'silica' && silicaTargetEnabled;
          const silicaTarget = Math.max(Number.parseFloat(silicaTargetPpmInput) || 0, 0);
          const targetPercent = silicaTarget > 0 ? (ppm / silicaTarget) * 100 : 0;
         if (ppm <= 0) return null;
         return (
           <div key={`supplemental-${id}`} className="grid grid-cols-[5.5rem_minmax(0,1fr)_5.5rem] items-center gap-x-3 gap-y-1 sm:grid-cols-[6rem_minmax(0,1fr)_6.5rem]">
             <span className="truncate text-xs text-violet-200" title={supplemental.name}>{supplemental.name}</span>
             <div className="min-w-0">
               <div
                 className="relative h-4 overflow-hidden rounded-full bg-slate-700/70"
                  aria-label={silicaHasTarget
                    ? `${supplemental.name}: ${formatLiveIonPpm(ppm)} ppm of ${formatLiveIonPpm(silicaTarget)} ppm target`
                    : `${supplemental.name}: ${formatLiveIonPpm(ppm)} ppm, display only`}
               >
                 <div
                   className="h-full rounded-full bg-violet-400/80 transition-all duration-300"
                    style={{ width: silicaHasTarget && silicaTarget > 0 ? `${Math.min(targetPercent, 100)}%` : '100%' }}
                 />
                 <span className="absolute inset-0 flex items-center justify-center text-[9px] font-semibold leading-none text-slate-950/80">
                    {silicaHasTarget
                      ? silicaTarget > 0 ? `${Math.round(targetPercent)}%` : '0 ppm target'
                      : 'display only'}
                 </span>
               </div>
               <div className="mt-1 text-[10px] text-violet-200">
                  {silicaHasTarget
                    ? `${formatLiveIonPpm(ppm)} ppm · target ${formatLiveIonPpm(silicaTarget)} ppm`
                    : `${formatLiveIonPpm(ppm)} ppm · no target set`}
               </div>
             </div>
              <span className="whitespace-nowrap text-right text-xs font-semibold tabular-nums text-violet-200">
               {formatLiveIonPpm(ppm)}
                <span className="font-normal text-slate-500">
                  {silicaHasTarget ? ` / ${formatLiveIonPpm(silicaTarget)}` : ' ppm'}
                </span>
             </span>
           </div>
         );
       })}
          <div data-testid="watermancer-classic-ratios" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-cyan-400/15 pt-3 text-xs font-semibold tabular-nums">
           <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
             Ratios{!hasModeledIons && <span className="ml-1 normal-case tracking-normal text-indigo-300/70">(preview)</span>}
           </span>
           <button type="button" onClick={() => onSwapRatio('gh-kh')} className="whitespace-nowrap rounded px-1 transition hover:bg-cyan-500/10" title="Swap GH and KH">
             <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{swappedRatios['gh-kh'] ? 'KH:GH' : 'GH:KH'}</span>
             <span className="ml-1" style={{ color: ION_MAP.magnesium.color.foreground }}>{swappedRatios['gh-kh'] ? 'KH' : 'GH'}</span>
             <span className="text-slate-500">:</span>
             <span style={{ color: ION_MAP.bicarbonate.color.foreground }}>{swappedRatios['gh-kh'] ? 'GH' : 'KH'}</span>
             <span className="ml-1 text-slate-300">{ghKhRatio}</span>
           </button>
           <button type="button" onClick={() => onSwapRatio('mg-ca')} className="whitespace-nowrap rounded px-1 transition hover:bg-cyan-500/10" title="Swap Mg and Ca">
              <span style={{ color: ION_MAP[ratioSummaries[0].first].color.foreground }}>{ratioSummaries[0].label.split(':')[0]}</span>
            <span className="text-slate-500">:</span>
              <span style={{ color: ION_MAP[ratioSummaries[0].second].color.foreground }}>{ratioSummaries[0].label.split(':')[1]}</span>
              <span className="ml-1 text-slate-300">{ratioSummaries[0]?.ratio}</span>
              <span className="ml-1 text-[10px] font-normal text-slate-500">({formatLiveIonPpm(ratioSummaries[0]?.total ?? 0)} ppm)</span>
           </button>
           <button type="button" onClick={() => onSwapRatio('cl-so4')} className="whitespace-nowrap rounded px-1 transition hover:bg-cyan-500/10" title="Swap Cl and SO₄">
               <span style={{ color: ION_MAP[ratioSummaries[1].first].color.foreground }}>{ratioSummaries[1].label.split(':')[0]}</span>
            <span className="text-slate-500">:</span>
               <span style={{ color: ION_MAP[ratioSummaries[1].second].color.foreground }}>{ratioSummaries[1].label.split(':')[1]}</span>
              <span className="ml-1 text-slate-300">{ratioSummaries[1]?.ratio}</span>
              <span className="ml-1 text-[10px] font-normal text-slate-500">({formatLiveIonPpm(ratioSummaries[1]?.total ?? 0)} ppm)</span>
           </button>
             <WatermancerIonRelationshipDisplay
               view={ionRelationshipView}
               onViewChange={setIonRelationshipView}
               potassium={ratioIons.potassium ?? 0}
               magnesium={ratioIons.magnesium ?? 0}
               sodium={ratioIons.sodium ?? 0}
               calcium={ratioIons.calcium ?? 0}
               combined={{
                 value: monovalentPercent,
                 total: monovalentTotal,
                 severity: monovalentPercentValue != null && monovalentPercentValue > 50
                   ? 'high'
                   : monovalentPercentValue != null && monovalentPercentValue > 30
                     ? 'warning'
                     : 'normal',
               }}
             />
              <WatermancerCustomIonRatio
                pair={customIonRatioPair}
                ionValues={ratioIons}
                onCycleSide={cycleCustomIonRatioSide}
              />
       </div>
        {readingsView === 'classic' && (
          <WatermancerMetricSummary
            targetMetrics={targetMetricValues}
            finalMetrics={finalMetricValues}
            source={activeMetricSource}
            preview={!hasModeledIons}
            targetLabel={targetLabel}
            onSourceChange={setMetricSource}
            inline
            hasTarget={hasTarget}
          />
        )}
      </div>
      </div>
      )}
      {readingsView === 'classic' && feedbackEnabled && spotlightIonIds.length > 0 && createPortal(
        <div
          className="pointer-events-auto fixed bottom-3 left-1/2 z-[70] w-[calc(100%-2rem)] max-w-5xl -translate-x-1/2 rounded-2xl border border-cyan-300/35 bg-slate-900/95 p-2.5 shadow-2xl shadow-slate-950/50 backdrop-blur-md sm:p-3"
          aria-label="Recently changed ion readings"
          aria-live="polite"
        >
          <div className="mb-2 flex items-center justify-between gap-3 px-1">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-200/80">
              Updated readings
            </span>
            <span className="text-[10px] text-slate-500">Final mixture</span>
          </div>
          <div className="grid gap-1.5">
            {spotlightIonIds.map(id => (
              <WatermancerIonReadingRow
                key={`spotlight-${id}`}
                id={id}
                actualIons={actualIons}
                targetIons={targetIons}
                activeProfile={activeProfile}
                 matchingMode={matchingMode}
                hasTarget={hasTarget}
                compact
              />
            ))}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
