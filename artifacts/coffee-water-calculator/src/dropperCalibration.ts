import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import {
  ACCOUNT_SYNC_REMOTE_CHANGE_EVENT,
  loadDiyConcentrateInputs,
  saveDiyConcentrateInputs,
  withDiyLotusCalibration,
  withDiyLotusDefaultCalibrationAcknowledgement,
} from './accountSyncStorage';
import {
  getDiyDropperRateForStyle,
  hasAnyDiyDropperCalibration,
  lotusMeasuredDropsPerMl,
  type LotusDropperCalibration,
  type LotusDropperStyle,
  type LotusStyleCalibrationInputs,
} from './lotusConcentrate';

/**
 * One dropper calibration shared by DIY, Lotus drops and Peak Kitchen.
 * Each sub-tab only picks which tip it doses with.
 */

const CALIBRATION_CHANGED_EVENT = 'watermancer:dropper-calibration-changed';
/** Set once the first-visit calibration window has been answered or closed. */
export const DROPPER_CALIBRATION_PROMPT_STORAGE_KEY = 'watermancer.dropper-calibration-prompt.v1';

type SharedDropperState = {
  calibrations: LotusStyleCalibrationInputs;
  acknowledgedStyles: LotusDropperStyle[];
};

function readSharedDropperState(): SharedDropperState {
  const inputs = loadDiyConcentrateInputs();
  return {
    calibrations: inputs.lotusCalibrationInputs ?? {},
    acknowledgedStyles: inputs.lotusDefaultCalibrationAcknowledgedStyles ?? [],
  };
}

function announceChange() {
  window.dispatchEvent(new Event(CALIBRATION_CHANGED_EVENT));
}

export function useSharedDropperCalibration(fallbackStraightDropsPerMl: number) {
  const [state, setState] = useState(readSharedDropperState);
  useEffect(() => {
    const sync = () => setState(readSharedDropperState());
    window.addEventListener(CALIBRATION_CHANGED_EVENT, sync);
    window.addEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CALIBRATION_CHANGED_EVENT, sync);
      window.removeEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const updateCalibration = useCallback((style: LotusDropperStyle, field: 'dropsInput' | 'weightInput', value: string) => {
    const current = readSharedDropperState().calibrations[style] ?? { dropsInput: '', weightInput: '', style };
    const next: LotusDropperCalibration = { ...current, [field]: value, style };
    saveDiyConcentrateInputs(withDiyLotusCalibration(loadDiyConcentrateInputs(), style, next));
    setState(readSharedDropperState());
    announceChange();
  }, []);

  const acceptDefault = useCallback((style: LotusDropperStyle) => {
    saveDiyConcentrateInputs(withDiyLotusDefaultCalibrationAcknowledgement(loadDiyConcentrateInputs(), style));
    setState(readSharedDropperState());
    announceChange();
  }, []);

  const rates: Record<LotusDropperStyle, number> = {
    straight: getDiyDropperRateForStyle('straight', fallbackStraightDropsPerMl, state.calibrations),
    round: getDiyDropperRateForStyle('round', fallbackStraightDropsPerMl, state.calibrations),
  };
  const isMeasured = (style: LotusDropperStyle) => lotusMeasuredDropsPerMl(state.calibrations[style]) !== null;
  return {
    calibrations: state.calibrations,
    acknowledgedStyles: state.acknowledgedStyles,
    rates,
    isMeasured,
    isSetUp: hasAnyDiyDropperCalibration(state.calibrations) || state.acknowledgedStyles.length > 0,
    updateCalibration,
    acceptDefault,
  };
}

// --- Open/closed state of the calibration window, shared across the tab. ---
let dialogOpen = false;
const listeners = new Set<() => void>();
function setDialogOpen(next: boolean) {
  if (dialogOpen === next) return;
  dialogOpen = next;
  listeners.forEach(listener => listener());
}
export function openDropperCalibration() {
  setDialogOpen(true);
}
export function closeDropperCalibration() {
  try {
    window.localStorage.setItem(DROPPER_CALIBRATION_PROMPT_STORAGE_KEY, 'seen');
  } catch {
    // Storage can be unavailable (private mode); the window may simply show again next visit.
  }
  setDialogOpen(false);
}
export function useDropperCalibrationOpen(): boolean {
  return useSyncExternalStore(
    listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => dialogOpen,
    () => false,
  );
}

/** True on the first Concentrates visit when no tip is calibrated and no default was accepted. */
export function shouldPromptDropperCalibration(): boolean {
  try {
    if (window.localStorage.getItem(DROPPER_CALIBRATION_PROMPT_STORAGE_KEY) === 'seen') return false;
  } catch {
    return false;
  }
  const { calibrations, acknowledgedStyles } = readSharedDropperState();
  return !hasAnyDiyDropperCalibration(calibrations) && acknowledgedStyles.length === 0;
}
