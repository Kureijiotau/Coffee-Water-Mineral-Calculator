// Recipe steps and the recipe card for the Lotus drops calculator: drops per bottle, no weighing.
import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import magnesiumBottle from '@assets/lotus-bottle-magnesium.webp';
import calciumBottle from '@assets/lotus-bottle-calcium.webp';
import potassiumBottle from '@assets/lotus-bottle-potassium.webp';
import sodiumBottle from '@assets/lotus-bottle-sodium.webp';
import { SALTS, ION_MAP, computeGH, computeIonTotals, computeKH, computeSaltIonPpmTotal, type IonId } from './waterData';
import { computeModeledTds, formatVolumeValue, volumeUnitShortLabel } from './calculatorShared';
import type { VolumeUnit } from './volumeUnits';
import { createRecipeShareCardModel, buildRecipeShareCardSvg, rasterizeRecipeShareCard, embedWaterRecipeJsonInPng } from './waterRecipeImage';
import { serializeRecipeFile, recipeFilenameSlug } from './recipes';
import type { LotusDropperStyle } from './lotusConcentrate';
import { LOTUS_BOTTLES, type LotusBottleId, type LotusDrops } from './lotusDrops';

const BOTTLE_PHOTOS: Record<LotusBottleId, string> = {
  magnesium: magnesiumBottle,
  calcium: calciumBottle,
  potassium: potassiumBottle,
  sodium: sodiumBottle,
};

const dropsText = (count: number) => `${count} ${count === 1 ? 'drop' : 'drops'}`;

function waterAmount(liters: number): string {
  const ml = liters * 1000;
  return ml >= 1000 ? `${Number((ml / 1000).toFixed(3))} L` : `${Number(ml.toFixed(0))} mL`;
}

export function LotusRecipeStepsModal({
  recipeName,
  drops,
  tip,
  liters,
  volumeUnit,
  saltTargets,
  onClose,
}: {
  recipeName: string;
  drops: LotusDrops;
  tip: LotusDropperStyle;
  liters: number;
  volumeUnit: VolumeUnit;
  saltTargets: Record<string, number>;
  onClose: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const tipLabel = tip === 'straight' ? 'Straight tip' : 'Round tip';
  const bottles = LOTUS_BOTTLES.filter(bottle => drops[bottle.id] > 0);
  const ions = computeIonTotals(saltTargets, {}, 1);
  const tds = computeModeledTds(saltTargets, {}, 1);
  const gh = computeGH(ions);
  const kh = computeKH(ions);
  const batchLabel = `${formatVolumeValue(liters, volumeUnit)} ${volumeUnitShortLabel(volumeUnit)}`;

  const cardModel = createRecipeShareCardModel({
    recipeName,
    batchLabel: `${batchLabel} batch · Lotus drops, ${tipLabel.toLowerCase()}`,
    waterSteps: [{ label: 'RO / distilled water', name: 'Add purified water', amount: waterAmount(liters) }],
    saltTitle: '02 · Add the Lotus drops',
    saltIntro: 'Add the drops of each bottle, then stir.',
    saltSteps: bottles.map((bottle, index) => {
      const salt = SALTS.find(item => item.id === bottle.saltId);
      return {
        name: `${index + 1}. Lotus ${bottle.label}`,
        formula: salt?.formula ?? '',
        form: tipLabel,
        amount: dropsText(drops[bottle.id]),
        contributionPpm: computeSaltIonPpmTotal(bottle.saltId, saltTargets[bottle.saltId] ?? 0),
      };
    }),
    finalStep: 'Stir well. Proceed with your brew method and adjust extraction to taste.',
    tdsTarget: tds,
    analysis: {
      source: 'final-mixture',
      ions: [
        ...(['calcium', 'magnesium', 'sodium', 'potassium'] as IonId[]).map(id => ({
          id, name: ION_MAP[id].name, formula: ION_MAP[id].formula, value: ions[id] ?? 0, category: 'Cations' as const,
        })),
        ...(['bicarbonate', 'chloride', 'sulfate'] as IonId[]).map(id => ({
          id, name: ION_MAP[id].name, formula: ION_MAP[id].formula, value: ions[id] ?? 0, category: 'Anions' as const,
        })),
      ],
      tds,
      gh,
      kh,
    },
  });

  const saveCard = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError(false);
    try {
      const rendered = buildRecipeShareCardSvg(cardModel);
      const blob = await rasterizeRecipeShareCard(rendered.svg, rendered.width, rendered.height, 'png', 3);
      // The card carries the recipe as salts, so importing it works in every tab.
      const payload = serializeRecipeFile({
        name: recipeName,
        salts: Object.fromEntries(Object.entries(saltTargets).map(([saltId, target]) => [
          saltId,
          { target: String(target), formIdx: SALTS.find(salt => salt.id === saltId)?.defaultFormIdx ?? 0 },
        ])),
        finishedWaterIons: ions,
        finishedWaterMetadata: { tds },
      });
      const png = embedWaterRecipeJsonInPng(await blob.arrayBuffer(), payload);
      const url = URL.createObjectURL(new Blob([png], { type: 'image/png' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${recipeFilenameSlug(recipeName)}.WATER.png`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (error) {
      console.error('[watermancer] Lotus recipe card export failed', error);
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2 backdrop-blur-sm sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex max-h-[calc(100dvh-1rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-rose-300/25 bg-slate-800 shadow-2xl"
        onClick={event => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Lotus recipe steps"
        data-testid="lotus-steps"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-700/50 bg-gradient-to-r from-rose-500/15 to-emerald-500/10 px-4 py-2.5">
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-white">{recipeName}</div>
            <div className="text-[11px] text-slate-400">{batchLabel} · {tipLabel}</div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-700/60 hover:text-slate-100" aria-label="Close recipe steps">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <ol className="space-y-2.5">
            <li className="flex items-center gap-3 rounded-xl border border-sky-400/15 bg-slate-900/35 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-400/20 text-xs font-bold text-sky-100">1</span>
              <div className="min-w-0 flex-1 text-sm text-slate-200">RO / distilled water</div>
              <span className="rounded-lg border border-cyan-300/30 bg-cyan-400/15 px-2 py-1 text-sm font-semibold tabular-nums text-cyan-100">{waterAmount(liters)}</span>
            </li>
            {bottles.map((bottle, index) => (
              <li key={bottle.id} className="flex items-center gap-3 rounded-xl border border-rose-300/15 bg-slate-900/35 p-3" data-testid={`lotus-step-${bottle.id}`}>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-400/20 text-xs font-bold text-rose-100">{index + 2}</span>
                <img src={BOTTLE_PHOTOS[bottle.id]} alt="" aria-hidden="true" className="h-12 w-auto shrink-0 object-contain" />
                <div className="min-w-0 flex-1 text-sm text-slate-200">Lotus {bottle.label}</div>
                <span className="rounded-lg border border-rose-300/30 bg-rose-400/15 px-2 py-1 text-sm font-semibold tabular-nums text-rose-100">{dropsText(drops[bottle.id])}</span>
              </li>
            ))}
            <li className="flex items-center gap-3 rounded-xl border border-emerald-300/15 bg-slate-900/35 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-xs font-bold text-emerald-100">{bottles.length + 2}</span>
              <div className="min-w-0 flex-1 text-sm text-slate-200">Stir, then brew</div>
            </li>
          </ol>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[['GH', gh], ['KH', kh], ['TDS', tds]].map(([label, value]) => (
              <div key={label as string} className="rounded-xl border border-slate-700/60 bg-slate-900/50 px-2 py-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</div>
                <div className="text-base font-semibold tabular-nums text-white">{(value as number).toFixed(1)}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="shrink-0 border-t border-slate-700/50 p-3">
          <button
            type="button"
            onClick={saveCard}
            disabled={saving || bottles.length === 0}
            data-testid="lotus-save-card"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-40"
          >
            <Download className="h-4 w-4" aria-hidden="true" /> {saving ? 'Saving…' : 'Save recipe card'}
          </button>
          {saveError && <p className="mt-2 text-center text-xs text-rose-300">The card could not be saved. Try again.</p>}
        </div>
      </div>
    </div>
  );
}
