import { useCallback, useEffect, useState } from 'react';
import {
  ACCOUNT_SYNC_REMOTE_CHANGE_EVENT,
  loadDiyConcentrateInputs,
  saveDiyConcentrateInputs,
} from './accountSyncStorage';
import {
  addBottle,
  emptyBottleShelf,
  removeBottle,
  renameBottle,
  sortedShelfBottles,
  updateBottleDrop,
  type BottleDraft,
  type BottleShelf,
} from './bottleShelf';

/** The shelf lives in the synced Concentrates record, next to the dropper calibrations. */

export const BOTTLE_SHELF_CHANGE_EVENT = 'cwm:bottle-shelf-change';

export function loadBottleShelf(): BottleShelf {
  return loadDiyConcentrateInputs().bottleShelf ?? emptyBottleShelf();
}

export function saveBottleShelf(shelf: BottleShelf): void {
  saveDiyConcentrateInputs({ ...loadDiyConcentrateInputs(), bottleShelf: shelf });
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(BOTTLE_SHELF_CHANGE_EVENT));
}

/** The shelf, kept current across tabs, sync and other parts of the page. */
export function useBottleShelf() {
  const [shelf, setShelf] = useState<BottleShelf>(loadBottleShelf);

  useEffect(() => {
    const reload = () => setShelf(loadBottleShelf());
    window.addEventListener(BOTTLE_SHELF_CHANGE_EVENT, reload);
    window.addEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, reload);
    window.addEventListener('storage', reload);
    return () => {
      window.removeEventListener(BOTTLE_SHELF_CHANGE_EVENT, reload);
      window.removeEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, reload);
      window.removeEventListener('storage', reload);
    };
  }, []);

  const update = useCallback((change: (current: BottleShelf) => BottleShelf) => {
    const next = change(loadBottleShelf());
    saveBottleShelf(next);
    setShelf(next);
  }, []);

  const save = useCallback((draft: BottleDraft) => {
    const result = addBottle(loadBottleShelf(), draft);
    if (result.added) {
      saveBottleShelf(result.shelf);
      setShelf(result.shelf);
    }
    return result;
  }, []);

  return {
    shelf,
    bottles: sortedShelfBottles(shelf),
    save,
    rename: (id: string, name: string) => update(current => renameBottle(current, id, name)),
    remove: (id: string) => update(current => removeBottle(current, id)),
    updateDrop: (id: string, draft: BottleDraft) => update(current => updateBottleDrop(current, id, draft)),
  };
}
