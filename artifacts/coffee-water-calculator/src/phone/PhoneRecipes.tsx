// Picking, saving and moving recipes in and out. The lists and the saves are App's own.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, Download, FilePlus2, FileUp, FlaskConical, Monitor, RotateCcw, Search, Sparkles, Trash2 } from 'lucide-react';
import { showWhatsNew } from '../WhatsNew';
import { filterPickerGroups } from '../recipePickerSearch';
import { RECIPE_IMPORT_ACCEPT } from '../recipeImport';
import type { PhoneStudioModel } from './phoneModel';
import { Sheet } from './ui';
import { SignatureSigil } from '../SignatureSigil';

const ACCENT_DOT = {
  cyan: 'bg-cyan-400',
  violet: 'bg-violet-400',
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  rose: 'bg-rose-400',
} as const;

const SAVED_PREFIX = 'Recipe · ';
const optionLabel = (label: string) => (label.startsWith(SAVED_PREFIX) ? label.slice(SAVED_PREFIX.length) : label);

export function ConfirmSheet({ open, onClose, title, body, confirmLabel, onConfirm, testId }: {
  open: boolean;
  onClose: () => void;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  testId?: string;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      testId={testId}
      footer={(
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onClose} className="phone-press h-12 rounded-2xl bg-slate-800 text-[15px] font-medium text-slate-200 active:bg-slate-700">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            data-testid={testId ? `${testId}-confirm` : undefined}
            className="phone-press h-12 rounded-2xl bg-rose-600 text-[15px] font-semibold text-white active:bg-rose-500"
          >
            {confirmLabel}
          </button>
        </div>
      )}
    >
      <p className="pb-2 text-[15px] leading-relaxed text-slate-300">{body}</p>
    </Sheet>
  );
}

export function RecipeLibrarySheet({ open, onClose, model, onPicked, onBlank }: {
  open: boolean;
  onClose: () => void;
  model: PhoneStudioModel;
  onPicked: () => void;
  /** A blank recipe was started. */
  onBlank?: () => void;
}) {
  const [query, setQuery] = useState('');
  const [deleting, setDeleting] = useState<{ id: string; name: string } | null>(null);
  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);
  const groups = useMemo(
    () => filterPickerGroups(model.recipe.pickerGroups.filter(group => group.label !== 'Current setup'), query),
    [model.recipe.pickerGroups, query],
  );
  const savedIds = new Set(model.recipe.savedRecipeIds);

  return (
    <>
      <Sheet open={open} onClose={onClose} title="Recipes" testId="phone-library" tall>
        <div className="sticky top-0 z-10 -mx-4 bg-slate-900 px-4 pb-2">
          <div className="flex h-11 items-center gap-2 rounded-2xl bg-slate-800 px-3">
            <Search className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search"
              aria-label="Search recipes"
              data-testid="phone-library-search"
              className="h-full min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-slate-500"
            />
          </div>
        </div>
        {!query && (
          <button
            type="button"
            onClick={() => {
              model.actions.clearSalts();
              onBlank?.();
              onPicked();
            }}
            data-testid="phone-library-blank"
            className="phone-press mb-3 mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-600 text-[14px] font-medium text-slate-300 active:bg-white/5"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Start a blank recipe
          </button>
        )}
        {groups.length === 0 ? (
          <p className="py-8 text-center text-[14px] text-slate-400">Nothing matches this search.</p>
        ) : (
          <div className="space-y-4 pb-2">
            {groups.map(group => (
              <section key={group.label}>
                <h3 className="flex items-center gap-2 px-1 pb-1.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                  {group.flair === 'signature'
                    ? <SignatureSigil className="h-3.5 w-3.5" />
                    : <span className={`h-1.5 w-1.5 rounded-full ${ACCENT_DOT[group.accent]}`} aria-hidden="true" />}
                  <span className={group.flair === 'signature' ? 'signature-recipe-name' : undefined}>{group.label}</span>
                </h3>
                <ul className={`overflow-hidden rounded-2xl ${group.flair === 'signature' ? 'signature-recipe-option bg-gradient-to-r from-amber-400/[0.12] via-slate-800/70 to-slate-800/70' : 'bg-slate-800/70'}`}>
                  {group.options.map(option => {
                    const selected = option.value === model.recipe.pickerValue;
                    const savedId = option.value.startsWith('recipe:') ? option.value.slice('recipe:'.length) : null;
                    const canDelete = Boolean(savedId && savedIds.has(savedId));
                    return (
                      <li key={option.value} className="flex items-center border-b border-white/5 last:border-b-0">
                        <button
                          type="button"
                          onClick={() => {
                            model.actions.pickRecipe(option.value);
                            onPicked();
                          }}
                          data-testid="phone-library-option"
                          data-value={option.value}
                          className={`flex min-h-[52px] min-w-0 flex-1 items-center gap-3 px-4 text-left active:bg-white/5 ${selected ? 'text-emerald-200' : 'text-white'}`}
                        >
                          {option.flair === 'signature' && <SignatureSigil className="-mr-1 h-[18px] w-[18px]" />}
                          <span className={`min-w-0 flex-1 truncate text-[15px] ${option.flair === 'signature' ? 'signature-recipe-name' : ''}`}>{optionLabel(option.label)}</span>
                          {option.hint && <span className="shrink-0 text-[12px] text-slate-400">{option.hint}</span>}
                          {selected && <Check className="h-5 w-5 shrink-0 text-emerald-300" aria-label="Current" />}
                        </button>
                        {canDelete && savedId && (
                          <button
                            type="button"
                            onClick={() => setDeleting({ id: savedId, name: optionLabel(option.label) })}
                            aria-label={`Delete ${optionLabel(option.label)}`}
                            className="inline-flex h-[52px] w-12 shrink-0 items-center justify-center text-slate-500 active:bg-rose-500/10 active:text-rose-300"
                          >
                            <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Sheet>
      <ConfirmSheet
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete recipe?"
        body={deleting ? `“${deleting.name}” will be gone from this device. This cannot be undone.` : ''}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleting) model.actions.deleteRecipe(deleting.id);
        }}
        testId="phone-delete-recipe"
      />
    </>
  );
}

export function SaveSheet({ open, onClose, model, onSaved }: {
  open: boolean;
  onClose: () => void;
  model: PhoneStudioModel;
  onSaved: (message: string) => void;
}) {
  const { recipe } = model;
  const hasWater = model.readings.hasWater;
  const updateTarget = recipe.editedFrom ?? (recipe.isSaved && recipe.savedId ? { id: recipe.savedId, name: recipe.name } : null);
  const [name, setName] = useState('');
  const [withWaters, setWithWaters] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    setName(recipe.isSaved ? `${recipe.name} (copy)` : recipe.editedFrom ? recipe.editedFrom.name : recipe.name !== 'Custom' ? recipe.name : recipe.suggestedName);
    setWithWaters(true);
    // Only the recipe name and its saved state decide the default: the sheet must not reset while open.
  }, [open]);
  const hasSalts = Object.values(model.salts.targets).some(value => value > 0);
  const keepWaters = hasWater && withWaters;

  const saveNew = () => {
    if (!name.trim()) {
      inputRef.current?.focus();
      return;
    }
    model.actions.saveRecipe(name.trim(), keepWaters);
    onSaved(`Saved “${name.trim()}”`);
    onClose();
  };
  const update = () => {
    if (!updateTarget) return;
    model.actions.updateRecipe(updateTarget.id, keepWaters);
    onSaved(`Updated “${updateTarget.name}”`);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Save recipe"
      testId="phone-save"
      footer={hasSalts ? (
        <div className="space-y-2">
          {updateTarget && (
            <button type="button" onClick={update} data-testid="phone-save-update" className="phone-press h-[52px] w-full truncate rounded-2xl bg-emerald-500 px-4 text-[16px] font-semibold text-slate-950 active:bg-emerald-400">
              Update “{updateTarget.name}”
            </button>
          )}
          <button
            type="button"
            onClick={saveNew}
            data-testid="phone-save-new"
            className={`phone-press h-[52px] w-full rounded-2xl text-[16px] font-semibold ${updateTarget ? 'bg-slate-800 text-slate-100 active:bg-slate-700' : 'bg-emerald-500 text-slate-950 active:bg-emerald-400'}`}
          >
            {updateTarget ? 'Save as new' : 'Save'}
          </button>
        </div>
      ) : undefined}
    >
      {hasSalts ? (
        <div className="space-y-3 pb-1">
          <label className="block">
            <span className="text-[12px] font-medium uppercase tracking-wide text-slate-400">Name</span>
            <input
              ref={inputRef}
              type="text"
              value={name}
              onChange={event => setName(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter') saveNew();
              }}
              enterKeyHint="done"
              data-testid="phone-save-name"
              className="mt-1 h-12 w-full rounded-2xl bg-slate-800 px-4 text-base text-white outline-none ring-emerald-400/50 focus:ring-2"
            />
          </label>
          {hasWater && (
            <label className="flex min-h-14 items-center gap-3 rounded-2xl bg-slate-800 px-4">
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] text-white">Keep the water</span>
                <span className="block text-[12px] text-slate-500">Mineral water and batch size come back with the recipe</span>
              </span>
              <input
                type="checkbox"
                checked={withWaters}
                onChange={event => setWithWaters(event.target.checked)}
                data-testid="phone-save-with-water"
                className="h-6 w-6 accent-emerald-500"
              />
            </label>
          )}
        </div>
      ) : (
        <p className="pb-4 text-[15px] text-slate-300">Add a salt first; a recipe needs at least one.</p>
      )}
    </Sheet>
  );
}

export function MoreSheet({ open, onClose, model, onStartOver }: {
  open: boolean;
  onClose: () => void;
  model: PhoneStudioModel;
  onStartOver: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const hasSalts = Object.values(model.salts.targets).some(value => value > 0);
  const item = (icon: ReactNode, label: string, hint: string, onClick: () => void, testId: string, tone = 'text-white', disabled = false) => (
    <li>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        data-testid={testId}
        className="flex min-h-[60px] w-full items-center gap-3.5 px-4 text-left active:bg-white/5 disabled:opacity-40"
      >
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-700/60">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className={`block text-[15px] font-medium ${tone}`}>{label}</span>
          <span className="block text-[12px] text-slate-500">{hint}</span>
        </span>
      </button>
    </li>
  );
  return (
    <Sheet open={open} onClose={onClose} title="More" testId="phone-more">
      <ul className="divide-y divide-white/5 overflow-hidden rounded-2xl bg-slate-800/70">
        {item(<FileUp className="h-[18px] w-[18px] text-sky-300" />, 'Import recipe', 'Recipe card, .WATER file, photo or text', () => fileRef.current?.click(), 'phone-more-import')}
        {item(<Download className="h-[18px] w-[18px] text-emerald-300" />, 'Download recipe file', 'A .WATER picture to share or import later', () => {
          model.actions.downloadRecipe();
          onClose();
        }, 'phone-more-download', 'text-white', !hasSalts)}
        {item(<FlaskConical className="h-[18px] w-[18px] text-fuchsia-300" />, 'Make a concentrate', 'Bottle this recipe to dose by the drop', () => {
          onClose();
          model.actions.makeConcentrate();
        }, 'phone-more-concentrate', 'text-white', !hasSalts)}
        {item(<RotateCcw className="h-[18px] w-[18px] text-rose-300" />, 'Start over', 'Clear salts, waters and batch', () => {
          onClose();
          onStartOver();
        }, 'phone-more-reset')}
        {item(<Sparkles className="h-[18px] w-[18px] text-amber-300" />, "What's new", 'What the latest update added', () => {
          onClose();
          showWhatsNew();
        }, 'phone-more-whats-new')}
        {item(<Monitor className="h-[18px] w-[18px] text-slate-300" />, 'Full site', 'Every tool, made for bigger screens', model.actions.openFullSite, 'phone-more-full-site')}
      </ul>
      <input
        ref={fileRef}
        type="file"
        accept={RECIPE_IMPORT_ACCEPT}
        className="hidden"
        data-testid="phone-import-input"
        onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          onClose();
          model.actions.importFile(file);
        }}
      />
    </Sheet>
  );
}
