import { useEffect, useState } from 'react';
import { ION_MAP, computeGH, computeKH, type IonId } from './waterData';
import {
  DEFAULT_CUSTOM_ION_RATIO_PAIR,
  advanceCustomIonRatioPair,
  loadCustomIonRatioPair,
  normalizeCustomIonRatioPair,
  saveCustomIonRatioPair,
  type CustomIonRatioPair,
  type CustomIonRatioSide,
} from './watermancerCustomIonRatio';

/** The ratios in the compact readings dock that can be read either way round. */
export type RatioSwapKey = 'gh-kh' | 'mg-ca' | 'cl-so4';

export type CompactDockRatio = {
  id: RatioSwapKey;
  label: string;
  value: string;
  detail?: string;
};

export type CompactDockMonovalentRatio = {
  value: string;
  total: number;
  severity: 'normal' | 'warning' | 'high';
};

/** Live readings: one decimal, two under 1 ppm, and a plain 0 when empty (owner's pick, 2026-12-25). */
export function formatLiveIonPpm(value: number): string {
  if (!Number.isFinite(value) || Math.abs(value) < 0.005) return '0';
  return value.toFixed(Math.abs(value) < 1 ? 2 : 1).replace(/\.?0+$/, '');
}

/** GH:KH, Mg:Ca, Cl:SO₄ and the monovalent share, as the compact dock shows them. */
export function compactDockRatioReadings(
  ratioIons: Record<IonId, number>,
  swappedRatios: Record<RatioSwapKey, boolean>,
): {
  ratios: CompactDockRatio[];
  monovalentRatio: CompactDockMonovalentRatio;
  pairwiseIonRatios: { potassium: number; magnesium: number; sodium: number; calcium: number };
} {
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
  const pairRatios = ([
    { first: 'magnesium', second: 'calcium', label: 'Mg:Ca', key: 'mg-ca' },
    { first: 'chloride', second: 'sulfate', label: 'Cl:SO₄', key: 'cl-so4' },
  ] as const).map(({ first, second, label, key }) => {
    const displayedFirst = swappedRatios[key] ? second : first;
    const displayedSecond = swappedRatios[key] ? first : second;
    const firstValue = ratioIons[displayedFirst] ?? 0;
    const secondValue = ratioIons[displayedSecond] ?? 0;
    return {
      id: key,
      label: swappedRatios[key] ? `${ION_MAP[second].formula}:${ION_MAP[first].formula}` : label,
      value: secondValue > 0 && Number.isFinite(firstValue / secondValue)
        ? `${(firstValue / secondValue).toFixed(1)}:1`
        : '—',
      detail: `${formatLiveIonPpm(firstValue + secondValue)} ppm total`,
    };
  });

  return {
    ratios: [
      { id: 'gh-kh', label: swappedRatios['gh-kh'] ? 'KH:GH' : 'GH:KH', value: ghKhRatio },
      ...pairRatios,
    ],
    monovalentRatio: {
      value: monovalentPercentValue == null ? '—' : `${monovalentPercentValue.toFixed(1)}%`,
      total: monovalentTotal,
      severity: monovalentPercentValue != null && monovalentPercentValue > 50
        ? 'high'
        : monovalentPercentValue != null && monovalentPercentValue > 30
          ? 'warning'
          : 'normal',
    },
    pairwiseIonRatios: {
      potassium: ratioIons.potassium ?? 0,
      magnesium: ratioIons.magnesium ?? 0,
      sodium: ratioIons.sodium ?? 0,
      calcium: ratioIons.calcium ?? 0,
    },
  };
}

/** The dock's pick-your-own ion ratio, remembered on this device. */
export function useCustomIonRatioPair(citrateAvailable: boolean): {
  pair: CustomIonRatioPair;
  cycleSide: (side: CustomIonRatioSide) => void;
} {
  const [pair, setPair] = useState<CustomIonRatioPair>(() => {
    try {
      return loadCustomIonRatioPair(localStorage);
    } catch {
      return { ...DEFAULT_CUSTOM_ION_RATIO_PAIR };
    }
  });
  useEffect(() => {
    const availablePair = normalizeCustomIonRatioPair(pair, citrateAvailable);
    if (availablePair.left !== pair.left || availablePair.right !== pair.right) {
      setPair(availablePair);
      return;
    }
    try {
      saveCustomIonRatioPair(availablePair, localStorage);
    } catch {
      // Keep the in-session selector usable if browser storage is unavailable.
    }
  }, [pair, citrateAvailable]);
  return {
    pair,
    cycleSide: side => setPair(current => advanceCustomIonRatioPair(current, side, citrateAvailable)),
  };
}
