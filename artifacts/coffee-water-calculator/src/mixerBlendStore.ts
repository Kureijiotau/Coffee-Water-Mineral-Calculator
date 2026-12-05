import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ACCOUNT_SYNC_REMOTE_CHANGE_EVENT,
  loadDiyConcentrateInputs,
  saveDiyConcentrateInputs,
} from './accountSyncStorage';
import {
  deleteMixerBlend,
  loadLegacyMixerBlends,
  saveMixerBlend,
  MIXER_BLENDS_CHANGE_EVENT,
  type MixerBlend,
  type MixerBlendCollection,
  type MixerBlendState,
} from './mixerBlend';

/**
 * Saved blends live in the synced Concentrates record, next to My bottles, so
 * they follow the account without a column of their own.
 */

/** Saved blends; blends from the old Mixer are converted the first time. */
export function loadMixerBlends(): MixerBlendCollection {
  const inputs = loadDiyConcentrateInputs();
  if (inputs.mixerBlends) return inputs.mixerBlends;
  const converted = loadLegacyMixerBlends();
  // Kept quietly: this runs while pages render, and they all read the same result.
  if (converted.records.length > 0) saveDiyConcentrateInputs({ ...inputs, mixerBlends: converted });
  return converted;
}

/** Store the saved blends and tell open pages; false when storage refused. */
export function saveMixerBlends(collection: MixerBlendCollection): boolean {
  const saved = saveDiyConcentrateInputs({ ...loadDiyConcentrateInputs(), mixerBlends: collection });
  if (saved && typeof window !== 'undefined') window.dispatchEvent(new Event(MIXER_BLENDS_CHANGE_EVENT));
  return saved;
}

/** Saved Mixer blends, kept current across tabs, sync and the page. */
export function useMixerBlends() {
  const [collection, setCollection] = useState<MixerBlendCollection>(loadMixerBlends);

  useEffect(() => {
    const reload = () => setCollection(loadMixerBlends());
    window.addEventListener(MIXER_BLENDS_CHANGE_EVENT, reload);
    window.addEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, reload);
    window.addEventListener('storage', reload);
    return () => {
      window.removeEventListener(MIXER_BLENDS_CHANGE_EVENT, reload);
      window.removeEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, reload);
      window.removeEventListener('storage', reload);
    };
  }, []);

  const save = useCallback((name: string, state: MixerBlendState) => {
    const result = saveMixerBlend(loadMixerBlends(), name, state);
    if (!result) return null;
    if (!saveMixerBlends(result.collection)) return 'storage-failed' as const;
    setCollection(result.collection);
    return result;
  }, []);

  const remove = useCallback((id: string) => {
    const next = deleteMixerBlend(loadMixerBlends(), id);
    if (!saveMixerBlends(next)) return false;
    setCollection(next);
    return true;
  }, []);

  const blends = useMemo<MixerBlend[]>(
    () => [...collection.records].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true })),
    [collection],
  );

  return { collection, blends, save, remove };
}
