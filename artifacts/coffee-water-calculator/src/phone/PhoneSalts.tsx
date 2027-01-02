// The salts of the recipe as thumb-sized cards. Targets are mg/L of the anhydrous salt in the finished water;
// the scale amount follows the chosen hydration form, exactly as on the full site. The steppers count in mg of
// the owned form for the whole batch, or in mg/L (ppm), one whole unit per tap.
import { useMemo, useState } from 'react';
import { Check, ChevronDown, Plus, X } from 'lucide-react';
import { CORE_SALT_IDS, ION_MAP, SALTS, WATERMANCER_SALT_ORDER, computeSaltMg, computeSaltTargetPpm, type SaltInfo } from '../waterData';
import { saltColor } from '../ChemColor';
import { HelpTip } from '../HelpTip';
import { SignatureSigil } from '../SignatureSigil';
import type { PhoneStudioModel } from './phoneModel';
import { formatAmount, formatIon, formatWeigh, saltMgDecimals, stepWhole } from './phoneFormat';
import { shortIonLabel } from './PhoneReadings';
import { AnimatedNumber, Sheet, Stepper } from './ui';

const ORDER = [
  ...WATERMANCER_SALT_ORDER,
  ...SALTS.map(salt => salt.id).filter(id => !(WATERMANCER_SALT_ORDER as readonly string[]).includes(id)),
];
const SALT_INDEX = new Map(SALTS.map((salt, index) => [salt.id, index]));

/** What one tap on a salt's − or + changes: 1 mg on the scale for the batch, or 1 mg/L (ppm). */
type SaltStepUnit = 'mg' | 'ppm';
const SALT_UNIT_KEY = 'watermancer-phone-salt-unit';

function useSaltStepUnit() {
  const [unit, setUnit] = useState<SaltStepUnit>(() => {
    try {
      return window.localStorage.getItem(SALT_UNIT_KEY) === 'ppm' ? 'ppm' : 'mg';
    } catch {
      return 'mg';
    }
  });
  const choose = (next: SaltStepUnit) => {
    setUnit(next);
    try {
      window.localStorage.setItem(SALT_UNIT_KEY, next);
    } catch {
      // Private browsing can refuse storage; the choice still holds for this visit.
    }
  };
  return [unit, choose] as const;
}

export const saltsInOrder = (ids: Iterable<string>) => {
  const wanted = new Set(ids);
  return ORDER.filter(id => wanted.has(id));
};

function SaltCard({
  salt,
  index,
  model,
  stepUnit,
  onRemove,
  onPickForm,
}: {
  salt: SaltInfo;
  index: number;
  model: PhoneStudioModel;
  stepUnit: SaltStepUnit;
  onRemove: () => void;
  onPickForm: () => void;
}) {
  const row = model.salts.rows[index];
  const target = model.salts.targets[salt.id] ?? 0;
  const dose = model.salts.dosing[salt.id] ?? 0;
  const form = salt.hydrationForms[row?.formIdx ?? salt.defaultFormIdx ?? 0] ?? salt.hydrationForms[0];
  const weighMg = computeSaltMg(dose, model.batch.liters, form.molarMass, salt.anhydrousMass);
  const weigh = formatWeigh(weighMg);
  const color = saltColor(salt.id);
  const covered = model.readings.hasWater && target > 0 && dose <= 0.0005;
  const trimmed = model.readings.hasWater && dose > 0.0005 && dose < target - 0.0005;
  // A signature recipe is weighed as written, on top of its water.
  const asMade = Boolean(model.recipe.signature) && dose > 0.0005;
  const inMg = stepUnit === 'mg';
  // In mg mode the stepper shows the recipe's weight of the owned form for the whole batch (before any water).
  const amount = inMg ? computeSaltMg(target, model.batch.liters, form.molarMass, salt.anhydrousMass) : target;
  const decimals = (value: number) => (inMg ? saltMgDecimals(value) : 2);
  const toTarget = (value: number) => (inMg ? computeSaltTargetPpm(value, model.batch.liters, form.molarMass, salt.anhydrousMass) : value);
  const update = (value: number | null) => model.actions.updateSalt(index, { target: value === null ? '' : formatAmount(toTarget(value), 4) });

  return (
    <li className="phone-card-in rounded-[24px] border border-white/[0.06] bg-slate-800/70 px-3 pb-3 pt-2.5 shadow-lg shadow-slate-950/30" data-testid={`phone-salt-${salt.id}`} data-salt-id={salt.id}>
      <div className="flex items-center gap-2.5 pl-1">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color, boxShadow: `0 0 10px ${color}` }} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold leading-5" style={{ color }}>{salt.name}</p>
          <button
            type="button"
            onClick={onPickForm}
            className="-ml-1 inline-flex min-h-7 items-center gap-1 rounded-lg px-1 text-[12px] text-slate-400 active:bg-white/5"
            aria-label={`Form: ${form.label}. Change form`}
            data-testid={`phone-salt-${salt.id}-form`}
          >
            {salt.formula} · {form.label}
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${salt.name}`}
          className="phone-press -mr-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 active:bg-white/5 active:text-slate-300"
        >
          <X className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-1.5">
        <Stepper
          value={amount}
          display={value => formatAmount(value, decimals(value))}
          unit={inMg ? 'mg' : 'ppm'}
          label={inMg ? `${salt.name} weight for the batch` : `${salt.name} target`}
          onStep={direction => update(stepWhole(amount, direction, decimals(amount)))}
          onCommit={update}
          canDecrease={target > 0}
          size="md"
          motion="roll"
          testId={`phone-salt-${salt.id}-target`}
        />
      </div>

      <div className="mt-2 flex min-h-9 items-center justify-between gap-2 rounded-2xl bg-slate-950/50 py-1.5 pl-3 pr-2">
        {covered ? (
          <span className="text-[13px] font-medium text-cyan-300" data-testid={`phone-salt-${salt.id}-covered`}>Covered by the water</span>
        ) : (
          <span className="flex min-w-0 items-baseline gap-1.5">
            <span className="text-[12px] text-slate-400">Weigh</span>
            <AnimatedNumber
              value={weighMg}
              format={value => {
                const amount = formatWeigh(value);
                return `${amount.value} ${amount.unit}`;
              }}
              className="text-[17px] font-semibold text-emerald-300"
            />
            <span className="sr-only" data-testid={`phone-salt-${salt.id}-weigh`}>{`${weigh.value} ${weigh.unit}`}</span>
            {trimmed ? <span className="rounded-md bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300">− water</span> : null}
            {asMade ? (
              <span className="inline-flex shrink-0 items-center gap-1 self-center rounded-md border border-amber-300/35 bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-100" data-testid={`phone-salt-${salt.id}-as-made`}>
                <SignatureSigil className="h-3 w-3" />
                as made
              </span>
            ) : null}
          </span>
        )}
        {target > 0 && (
          <span className="flex shrink-0 gap-1">
            {salt.ions.map(part => {
              const ion = ION_MAP[part.ionId];
              return (
                <span
                  key={part.ionId}
                  className="rounded-full px-1.5 py-0.5 text-[11px] font-medium tabular-nums"
                  style={{ color: ion.color.foreground, background: ion.color.soft }}
                >
                  {shortIonLabel(part.ionId)} {formatIon(target * part.fraction)}
                </span>
              );
            })}
          </span>
        )}
      </div>
    </li>
  );
}

export function SaltsSection({
  model,
  visibleIds,
  onAdd,
  onRemove,
}: {
  model: PhoneStudioModel;
  visibleIds: string[];
  onAdd: () => void;
  onRemove: (saltId: string) => void;
}) {
  const [formFor, setFormFor] = useState<string | null>(null);
  const [stepUnit, setStepUnit] = useSaltStepUnit();
  const formSalt = formFor ? SALTS.find(salt => salt.id === formFor) : undefined;
  const formIndex = formFor ? SALT_INDEX.get(formFor) ?? -1 : -1;
  const currentFormIdx = formIndex >= 0 ? model.salts.rows[formIndex]?.formIdx : undefined;

  return (
    <section aria-labelledby="phone-salts-title" className="px-3" data-testid="phone-salts-section">
      <div className="flex items-center justify-between px-1 pb-2 pt-5">
        <h2 id="phone-salts-title" className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          Salts
          <HelpTip
            testId="phone-salts-help"
            label="About salt amounts"
            align="left"
            text="mg: each tap is 1 mg of the salt, in the form you own, for the whole batch. ppm: each tap is 1 mg of dry (anhydrous) salt per liter of finished water. With mineral water, the salts go in as written, on top of it; turn on Water covers the recipe to cut them back by what the water brings."
          />
        </h2>
        <div className="flex rounded-full bg-slate-900/80 p-1" role="group" aria-label="Salt amounts in" data-testid="phone-salt-unit">
          {(['mg', 'ppm'] as const).map(option => (
            <button
              key={option}
              type="button"
              onClick={() => setStepUnit(option)}
              aria-pressed={stepUnit === option}
              data-testid={`phone-salt-unit-${option}`}
              className={`h-8 min-w-12 rounded-full px-3 text-[13px] font-semibold transition-colors ${stepUnit === option ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'}`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      {visibleIds.length === 0 ? (
        <div className="rounded-[26px] border border-dashed border-slate-700 px-5 py-7 text-center">
          <p className="text-[15px] font-medium text-slate-300">No salts yet</p>
          <p className="mt-1 text-[13px] text-slate-500">Pick a recipe above or add salts.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {visibleIds.map(id => {
            const index = SALT_INDEX.get(id);
            const salt = index === undefined ? undefined : SALTS[index];
            if (!salt || index === undefined) return null;
            return (
              <SaltCard
                key={id}
                salt={salt}
                index={index}
                model={model}
                stepUnit={stepUnit}
                onRemove={() => onRemove(id)}
                onPickForm={() => setFormFor(id)}
              />
            );
          })}
        </ul>
      )}
      <button
        type="button"
        onClick={onAdd}
        data-testid="phone-add-salt"
        className="phone-press mt-2.5 flex h-14 w-full items-center justify-center gap-2 rounded-[22px] border border-emerald-400/25 bg-emerald-500/10 text-[15px] font-semibold text-emerald-200 active:bg-emerald-500/20"
      >
        <Plus className="h-5 w-5" aria-hidden="true" />
        Add salt
      </button>

      <Sheet open={Boolean(formSalt)} onClose={() => setFormFor(null)} title={formSalt ? `${formSalt.name} form` : 'Form'} testId="phone-form-sheet">
        <p className="pb-2 text-[13px] text-slate-400">The form on your label. It changes only the weight, not the water.</p>
        <ul className="space-y-1.5">
          {formSalt?.hydrationForms.map((form, formIdx) => {
            const selected = formIdx === currentFormIdx;
            return (
              <li key={form.label}>
                <button
                  type="button"
                  onClick={() => {
                    if (formIndex >= 0) model.actions.updateSalt(formIndex, { formIdx });
                    setFormFor(null);
                  }}
                  className={`phone-press flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 text-left ${selected ? 'bg-emerald-500/15 ring-1 ring-emerald-400/40' : 'bg-slate-800 active:bg-slate-700'}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-medium text-white">{form.label}</span>
                    <span className="block text-[12px] text-slate-500">{formatAmount(form.molarMass, 3)} g/mol</span>
                  </span>
                  {selected && <Check className="h-5 w-5 text-emerald-300" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </section>
  );
}

export function AddSaltSheet({
  open,
  onClose,
  hiddenIds,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  /** Salts already on screen. */
  hiddenIds: string[];
  onPick: (saltId: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const available = useMemo(() => ORDER.filter(id => !hiddenIds.includes(id)), [hiddenIds]);
  const core = available.filter(id => CORE_SALT_IDS.has(id));
  const more = available.filter(id => !CORE_SALT_IDS.has(id));
  const renderSalt = (id: string) => {
    const salt = SALTS[SALT_INDEX.get(id) ?? -1];
    if (!salt) return null;
    const color = saltColor(id);
    return (
      <li key={id}>
        <button
          type="button"
          onClick={() => onPick(id)}
          data-testid={`phone-add-salt-${id}`}
          className="phone-press flex min-h-[60px] w-full items-center gap-3 rounded-2xl bg-slate-800/80 px-4 text-left active:bg-slate-700"
        >
          <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: color }} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-medium" style={{ color }}>{salt.name}</span>
            <span className="block text-[12px] text-slate-500">{salt.formula}</span>
          </span>
          <span className="flex shrink-0 gap-1">
            {salt.ions.map(part => (
              <span key={part.ionId} className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold" style={{ color: ION_MAP[part.ionId].color.foreground, background: ION_MAP[part.ionId].color.soft }}>
                {shortIonLabel(part.ionId)}
              </span>
            ))}
          </span>
        </button>
      </li>
    );
  };
  return (
    <Sheet open={open} onClose={onClose} title="Add salt" testId="phone-add-salt-sheet">
      {available.length === 0 ? (
        <p className="py-6 text-center text-[14px] text-slate-400">Every salt is already in the recipe.</p>
      ) : (
        <>
          <ul className="space-y-1.5">{core.map(renderSalt)}</ul>
          {more.length > 0 && (
            showAll || core.length === 0 ? (
              <ul className="mt-1.5 space-y-1.5">{more.map(renderSalt)}</ul>
            ) : (
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="mt-2 flex h-12 w-full items-center justify-center gap-1 rounded-2xl text-[14px] font-medium text-slate-300 active:bg-white/5"
              >
                More salts ({more.length})
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </button>
            )
          )}
        </>
      )}
    </Sheet>
  );
}
