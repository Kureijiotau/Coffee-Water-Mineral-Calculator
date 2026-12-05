import type { AccountSyncData } from "@workspace/api-client-react";
import {
  mergeProfileCollections,
  mergeWatermancerProfileCollections,
  sameProfileCollection,
} from "./profileSync";
import type {
  AccountSyncLocalData,
  DiyConcentrateStoredInputs,
} from "./accountSyncStorage";
import { migrateConcentrateWorkspaceStateOnce } from "./concentrateWorkspaceState";
import { mergeSyncedCollections } from "./syncCollections";
import { mergeBottleShelves } from "./bottleShelf";
import { mergeMixerBlendCollections } from "./mixerBlend";
import {
  retireWaterTastings,
  type CoffeeGrade,
  type CoffeeGradeCollection,
  type CoffeeGradeDeletionMarker,
} from "./coffeeGrading";

const EMPTY_ACCOUNT_DATA: AccountSyncData = {
  revision: 0,
  updatedAt: null,
  alchemistProfiles: [],
  watermancerProfiles: [],
  diyConcentrateInputs: null,
  waterTastings: [],
  waterTastingDeletions: [],
};

export function accountSyncRemoteToLocal(data: AccountSyncData): AccountSyncLocalData {
  return {
    alchemistProfiles: data.alchemistProfiles as unknown as AccountSyncLocalData["alchemistProfiles"],
    watermancerProfiles: data.watermancerProfiles as unknown as AccountSyncLocalData["watermancerProfiles"],
    diyConcentrateInputs: data.diyConcentrateInputs
      ? migrateConcentrateWorkspaceStateOnce(data.diyConcentrateInputs as DiyConcentrateStoredInputs)
      : null,
    waterTastingCollection: remoteCoffeeGrades(data),
  };
}

/** The account's coffee grades, with water tastings from the retired formats turned into deletions. */
function remoteCoffeeGrades(data: AccountSyncData): CoffeeGradeCollection {
  const kept = retireWaterTastings(
    data.waterTastings,
    data.waterTastingDeletions as CoffeeGradeDeletionMarker[],
  );
  return { records: kept.records as CoffeeGrade[], deletions: kept.deletions };
}

function preserveLocalConcentrateMeasurements(
  preferred: DiyConcentrateStoredInputs | null,
  fallback: DiyConcentrateStoredInputs | null,
): DiyConcentrateStoredInputs | null {
  if (!preferred) return fallback
    ? migrateConcentrateWorkspaceStateOnce(fallback)
    : null;

  return migrateConcentrateWorkspaceStateOnce({
    ...withSavedItemsFrom(preferred, fallback),
    ...(preferred.lotusCalibrationInputs === undefined && fallback?.lotusCalibrationInputs
      ? { lotusCalibrationInputs: fallback.lotusCalibrationInputs }
      : {}),
    ...(preferred.lotusStockDropMeasurements === undefined && fallback?.lotusStockDropMeasurements
      ? { lotusStockDropMeasurements: fallback.lotusStockDropMeasurements }
      : {}),
    ...(preferred.lotusDefaultCalibrationAcknowledgedStyles === undefined
      && fallback?.lotusDefaultCalibrationAcknowledgedStyles
      ? { lotusDefaultCalibrationAcknowledgedStyles: fallback.lotusDefaultCalibrationAcknowledgedStyles }
      : {}),
    ...(preferred.calibrationDropsInput === undefined && fallback?.calibrationDropsInput !== undefined
      ? { calibrationDropsInput: fallback.calibrationDropsInput }
      : {}),
    ...(preferred.calibrationWeightInput === undefined && fallback?.calibrationWeightInput !== undefined
      ? { calibrationWeightInput: fallback.calibrationWeightInput }
      : {}),
  });
}

export function mergeCoffeeGradeCollections(
  first: CoffeeGradeCollection,
  second: CoffeeGradeCollection,
): CoffeeGradeCollection {
  return mergeSyncedCollections<CoffeeGrade>(first, second);
}

export function mergeAccountSyncWithRemote(
  baseline: AccountSyncData,
  local: AccountSyncLocalData,
  remote: AccountSyncData,
): AccountSyncData {
  const remoteLocal = accountSyncRemoteToLocal(remote);
  const localDiyChanged = JSON.stringify(local.diyConcentrateInputs)
    !== JSON.stringify(baseline.diyConcentrateInputs);
  const remoteDiyChanged = JSON.stringify(remote.diyConcentrateInputs)
    !== JSON.stringify(baseline.diyConcentrateInputs);
  const localDiyVersion = local.diyConcentrateInputs?.concentrateWorkspaceMigrationVersion ?? 0;
  const remoteDiyVersion = remote.diyConcentrateInputs?.concentrateWorkspaceMigrationVersion ?? 0;
  const preferLocalDiy = remote.diyConcentrateInputs === null
    || (localDiyVersion >= 1 && remoteDiyVersion < 1)
    || (localDiyChanged && !remoteDiyChanged && !(remoteDiyVersion >= 1 && localDiyVersion < 1));
  const localTastings = local.waterTastingCollection;
  const remoteTastings = remoteLocal.waterTastingCollection;
  const preferredDiy = preferLocalDiy
    ? local.diyConcentrateInputs
    : remoteLocal.diyConcentrateInputs;
  const fallbackDiy = preferLocalDiy
    ? remoteLocal.diyConcentrateInputs
    : local.diyConcentrateInputs;

  return {
    ...remote,
    alchemistProfiles: mergeProfileCollections(
      baseline.alchemistProfiles as unknown as AccountSyncLocalData["alchemistProfiles"],
      local.alchemistProfiles,
      remoteLocal.alchemistProfiles,
    ) as unknown as AccountSyncData["alchemistProfiles"],
    watermancerProfiles: mergeWatermancerProfileCollections(
      baseline.watermancerProfiles as unknown as AccountSyncLocalData["watermancerProfiles"],
      local.watermancerProfiles,
      remoteLocal.watermancerProfiles,
    ) as unknown as AccountSyncData["watermancerProfiles"],
    // If the account already has DIY values, keep them authoritative when this
    // device has no saved baseline or when the remote value changed elsewhere.
    diyConcentrateInputs: preserveLocalConcentrateMeasurements(preferredDiy, fallbackDiy),
    waterTastings: mergeCoffeeGradeCollections(
      localTastings ?? remoteTastings ?? { records: [], deletions: [] },
      remoteTastings ?? { records: [], deletions: [] },
    ).records as unknown as AccountSyncData["waterTastings"],
    waterTastingDeletions: mergeCoffeeGradeCollections(
      localTastings ?? remoteTastings ?? { records: [], deletions: [] },
      remoteTastings ?? { records: [], deletions: [] },
    ).deletions as unknown as AccountSyncData["waterTastingDeletions"],
  };
}

export function rebaseAccountSyncLocalChanges(
  inFlightLocal: AccountSyncLocalData,
  latestLocal: AccountSyncLocalData,
  remote: AccountSyncData,
): AccountSyncData {
  const remoteLocal = accountSyncRemoteToLocal(remote);
  const latestDiyVersion = latestLocal.diyConcentrateInputs?.concentrateWorkspaceMigrationVersion ?? 0;
  const remoteDiyVersion = remote.diyConcentrateInputs?.concentrateWorkspaceMigrationVersion ?? 0;
  const latestDiyChanged = JSON.stringify(latestLocal.diyConcentrateInputs)
    !== JSON.stringify(inFlightLocal.diyConcentrateInputs);
  const preferLatestDiy = remote.diyConcentrateInputs === null
    || (latestDiyVersion >= 1 && remoteDiyVersion < 1)
    || latestDiyChanged;
  const preferredDiy = preferLatestDiy
    ? latestLocal.diyConcentrateInputs
    : remoteLocal.diyConcentrateInputs;
  const fallbackDiy = preferLatestDiy
    ? remoteLocal.diyConcentrateInputs
    : latestLocal.diyConcentrateInputs;
  return {
    ...remote,
    alchemistProfiles: mergeProfileCollections(
      inFlightLocal.alchemistProfiles,
      latestLocal.alchemistProfiles,
      remoteLocal.alchemistProfiles,
    ) as unknown as AccountSyncData["alchemistProfiles"],
    watermancerProfiles: mergeWatermancerProfileCollections(
      inFlightLocal.watermancerProfiles,
      latestLocal.watermancerProfiles,
      remoteLocal.watermancerProfiles,
    ) as unknown as AccountSyncData["watermancerProfiles"],
    diyConcentrateInputs: preserveLocalConcentrateMeasurements(preferredDiy, fallbackDiy),
    ...(() => {
      const latestCollection = latestLocal.waterTastingCollection
        ?? remoteLocal.waterTastingCollection
        ?? { records: [], deletions: [] };
      const remoteCollection = remoteLocal.waterTastingCollection
        ?? { records: [], deletions: [] };
      const merged = mergeCoffeeGradeCollections(latestCollection, remoteCollection);
      return {
        waterTastings: merged.records as unknown as AccountSyncData["waterTastings"],
        waterTastingDeletions: merged.deletions as unknown as AccountSyncData["waterTastingDeletions"],
      };
    })(),
  };
}

export function accountSyncDataMatchesRemote(
  local: AccountSyncData,
  remote: AccountSyncData,
): boolean {
  return sameProfileCollection(
    local.alchemistProfiles as unknown as AccountSyncLocalData["alchemistProfiles"],
    remote.alchemistProfiles as unknown as AccountSyncLocalData["alchemistProfiles"],
  )
    && sameProfileCollection(
      local.watermancerProfiles as unknown as AccountSyncLocalData["watermancerProfiles"],
      remote.watermancerProfiles as unknown as AccountSyncLocalData["watermancerProfiles"],
    )
    && JSON.stringify(local.diyConcentrateInputs)
      === JSON.stringify(remote.diyConcentrateInputs)
    && JSON.stringify(local.waterTastings) === JSON.stringify(remote.waterTastings)
    && JSON.stringify(local.waterTastingDeletions) === JSON.stringify(remote.waterTastingDeletions);
}

export function accountSyncLocalDataMatchesRemote(
  local: AccountSyncLocalData,
  remote: AccountSyncData,
): boolean {
  const remoteLocal = accountSyncRemoteToLocal(remote);
  return sameProfileCollection(local.alchemistProfiles, remoteLocal.alchemistProfiles)
    && sameProfileCollection(local.watermancerProfiles, remoteLocal.watermancerProfiles)
    && JSON.stringify(local.diyConcentrateInputs) === JSON.stringify(remoteLocal.diyConcentrateInputs)
    && (local.waterTastingCollection === null
      || JSON.stringify(local.waterTastingCollection) === JSON.stringify(remoteLocal.waterTastingCollection));
}

/**
 * Bottles and saved Mixer blends merge one by one, so one saved on another
 * device (or as a guest) is never lost; the other settings stay as they are.
 */
function withSavedItemsFrom(
  kept: DiyConcentrateStoredInputs,
  other: DiyConcentrateStoredInputs | null,
): DiyConcentrateStoredInputs {
  const bottleShelf = mergeBottleShelves(kept.bottleShelf, other?.bottleShelf);
  const mixerBlends = kept.mixerBlends && other?.mixerBlends
    ? mergeMixerBlendCollections(kept.mixerBlends, other.mixerBlends)
    : kept.mixerBlends ?? other?.mixerBlends;
  return {
    ...kept,
    ...(bottleShelf ? { bottleShelf } : {}),
    ...(mixerBlends ? { mixerBlends } : {}),
  };
}

export function mergeFirstDeviceAccountData(
  account: AccountSyncLocalData,
  guest: AccountSyncLocalData,
): AccountSyncLocalData {
  return {
    alchemistProfiles: mergeProfileCollections(
      [],
      account.alchemistProfiles,
      guest.alchemistProfiles,
    ),
    watermancerProfiles: mergeWatermancerProfileCollections(
      [],
      account.watermancerProfiles,
      guest.watermancerProfiles,
      account.watermancerProfiles.map(profile => profile.id),
    ),
    diyConcentrateInputs: account.diyConcentrateInputs
      ? withSavedItemsFrom(account.diyConcentrateInputs, guest.diyConcentrateInputs)
      : guest.diyConcentrateInputs,
    waterTastingCollection: account.waterTastingCollection === null
      ? guest.waterTastingCollection
      : guest.waterTastingCollection === null
        ? account.waterTastingCollection
        : mergeCoffeeGradeCollections(account.waterTastingCollection, guest.waterTastingCollection),
  };
}

export function emptyAccountSyncData(): AccountSyncData {
  return { ...EMPTY_ACCOUNT_DATA };
}