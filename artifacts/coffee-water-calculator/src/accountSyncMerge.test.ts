import { describe, expect, it } from "vitest";
import type { AccountSyncData } from "@workspace/api-client-react";
import { readConcentrateWorkspaceState } from "./concentrateWorkspaceState";
import type { WaterProfile } from "@/waterData";
import {
  accountSyncRemoteToLocal,
  emptyAccountSyncData,
  mergeAccountSyncWithRemote,
  mergeFirstDeviceAccountData,
  mergeCoffeeGradeCollections,
  rebaseAccountSyncLocalChanges,
} from "./accountSyncMerge";
import type { AccountSyncLocalData } from "./accountSyncStorage";
import type { WatermancerProfile } from "./watermancerProfiles";
import { createStartingScores, type CoffeeGrade } from "./coffeeGrading";
import {
  deduplicateWatermancerProfiles,
  remapSavedWatermancerTargetSource,
} from "./profileSync";

function alchemistProfile(id: string, name: string): WaterProfile {
  return {
    id,
    name,
    locked: false,
    ranges: {} as WaterProfile["ranges"],
  };
}

function targetProfile(id: string, name: string): WatermancerProfile {
  return {
    id,
    name,
    targets: { calcium: 100 },
  };
}

function serverData(overrides: Partial<AccountSyncData> = {}): AccountSyncData {
  return { ...emptyAccountSyncData(), ...overrides };
}

function localData(overrides: Partial<AccountSyncLocalData> = {}): AccountSyncLocalData {
  return {
    alchemistProfiles: [],
    watermancerProfiles: [],
    diyConcentrateInputs: null,
    waterTastingCollection: { records: [], deletions: [] },
    ...overrides,
  };
}

function tastingRecord(id: string, updatedAt: string, notes?: string): CoffeeGrade {
  return {
    id,
    scoringVersion: 3,
    coffee: { name: "Ethiopia Guji" },
    scores: createStartingScores(),
    flavorTags: [],
    ...(notes ? { notes } : {}),
    createdAt: "2026-09-28T09:00:00.000Z",
    updatedAt,
  };
}

describe("account sync merge", () => {
  it("keeps independent profile additions and a local edit to the same profile", () => {
    const baseline = serverData({
      alchemistProfiles: [alchemistProfile("shared", "Original")],
      watermancerProfiles: [targetProfile("shared-target", "Original target")],
    });
    const local = localData({
      alchemistProfiles: [
        alchemistProfile("shared", "Edited here"),
        alchemistProfile("local-only", "Local addition"),
      ],
      watermancerProfiles: [
        targetProfile("shared-target", "Edited here"),
        targetProfile("local-target", "Local target"),
      ],
    });
    const remote = serverData({
      revision: 4,
      alchemistProfiles: [
        alchemistProfile("shared", "Original"),
        alchemistProfile("remote-only", "Remote addition"),
      ],
      watermancerProfiles: [
        targetProfile("shared-target", "Original target"),
        targetProfile("remote-target", "Remote target"),
      ],
    });

    const merged = mergeAccountSyncWithRemote(baseline, local, remote);

    expect(merged.alchemistProfiles.map(profile => [profile.id, profile.name])).toEqual([
      ["shared", "Edited here"],
      ["remote-only", "Remote addition"],
      ["local-only", "Local addition"],
    ]);
    expect(merged.watermancerProfiles.map(profile => [profile.id, profile.name])).toEqual([
      ["shared-target", "Edited here"],
      ["remote-target", "Remote target"],
      ["local-target", "Local target"],
    ]);
  });

  it("keeps the migrated concentrate workspace over a legacy remote value", () => {
    const baseline = serverData({
      diyConcentrateInputs: { desiredPpmInput: "500" },
    });
    const workspaceState = {
      selectedGoal: "diy",
      diyMode: "stock-builder",
      diyRecipe: { selectedRecipeId: null, handoff: null, plan: null },
      diyStockBuilder: null,
      lotusDrops: null,
      apaxLab: { recipeId: "apax-lab-tonik", batchMassG: "100" },
    };
    const migratedInputs = {
      concentrateWorkspaceMigrationVersion: 1,
      concentrateWorkspaceState: workspaceState,
      lotusCalibrationInputs: {
        round: { dropsInput: "100", weightInput: "5", style: "round" },
      },
    } as unknown as NonNullable<AccountSyncLocalData["diyConcentrateInputs"]>;
    const local = localData({ diyConcentrateInputs: migratedInputs });
    const remote = serverData({
      revision: 3,
      diyConcentrateInputs: { desiredPpmInput: "750" },
    });

    const merged = mergeAccountSyncWithRemote(baseline, local, remote);

    expect(merged.diyConcentrateInputs).toEqual({
      ...migratedInputs,
      concentrateWorkspaceState: readConcentrateWorkspaceState(migratedInputs.concentrateWorkspaceState),
    });
  });

  it("migrates legacy concentrate data when restoring an account with no local copy", () => {
    const remote = serverData({
      diyConcentrateInputs: {
        desiredPpmInput: "750",
        massStockPlan: {
          version: 2,
          basis: "mass",
          strategy: "individual",
          finalLiters: 1,
          groups: [{
            id: "legacy-magnesium",
            totalStockMassG: 100,
            strength: 20,
            saltIds: ["mgso4"],
            calibration: null,
          }],
        },
      },
    });

    const restored = accountSyncRemoteToLocal(remote);

    expect(restored.diyConcentrateInputs).toMatchObject({
      concentrateWorkspaceMigrationVersion: 1,
      concentrateWorkspaceState: {
        selectedGoal: "diy",
        diyMode: "recipe",
      },
    });
    expect(restored.diyConcentrateInputs?.massStockPlan).toBeUndefined();
    expect(restored.diyConcentrateInputs?.desiredPpmInput).toBeUndefined();
  });

  it("keeps versioned workspace state when rebasing over a legacy conflict response", () => {
    const migratedInputs = {
      concentrateWorkspaceMigrationVersion: 1,
      concentrateWorkspaceState: {
        selectedGoal: "lotus",
        diyMode: "recipe",
        diyRecipe: { selectedRecipeId: null, handoff: null, plan: null },
        diyStockBuilder: null,
        lotusDrops: null,
        apaxLab: { recipeId: "apax-lab-tonik", batchMassG: "100" },
      },
    } as unknown as NonNullable<AccountSyncLocalData["diyConcentrateInputs"]>;
    const local = localData({ diyConcentrateInputs: migratedInputs });
    const remote = serverData({
      revision: 4,
      diyConcentrateInputs: { stockWeightInput: "legacy" },
    });

    const rebased = rebaseAccountSyncLocalChanges(local, local, remote);

    expect(rebased.diyConcentrateInputs).toEqual({
      ...migratedInputs,
      concentrateWorkspaceState: readConcentrateWorkspaceState(migratedInputs.concentrateWorkspaceState),
    });
  });

  it("preserves local Lotus measurements when a newer remote workspace omits them", () => {
    const state = {
      selectedGoal: "diy",
      diyMode: "stock-builder",
      diyRecipe: { selectedRecipeId: null, handoff: null, plan: null },
      diyStockBuilder: null,
      lotusDrops: null,
      apaxLab: { recipeId: "apax-lab-tonik", batchMassG: "100" },
    };
    const baselineInputs = {
      concentrateWorkspaceMigrationVersion: 1,
      concentrateWorkspaceState: state,
    };
    const localInputs = {
      ...baselineInputs,
      lotusCalibrationInputs: {
        straight: { dropsInput: "100", weightInput: "5", style: "straight" },
      },
      lotusStockDropMeasurements: {
        magnesium: { dropsInput: "20", weightInput: "1.8" },
      },
      lotusDefaultCalibrationAcknowledgedStyles: ["round"],
    } as unknown as NonNullable<AccountSyncLocalData["diyConcentrateInputs"]>;
    const remoteInputs = {
      ...baselineInputs,
      concentrateWorkspaceState: {
        ...state,
        selectedGoal: "apax",
      },
    } as unknown as NonNullable<AccountSyncData["diyConcentrateInputs"]>;
    const merged = mergeAccountSyncWithRemote(
      serverData({ diyConcentrateInputs: baselineInputs as never }),
      localData({ diyConcentrateInputs: localInputs }),
      serverData({ revision: 5, diyConcentrateInputs: remoteInputs }),
    );

    expect(merged.diyConcentrateInputs?.concentrateWorkspaceState?.selectedGoal).toBe("apax");
    expect(merged.diyConcentrateInputs?.lotusCalibrationInputs).toEqual(localInputs.lotusCalibrationInputs);
    expect(merged.diyConcentrateInputs?.lotusStockDropMeasurements).toEqual(localInputs.lotusStockDropMeasurements);
    expect(merged.diyConcentrateInputs?.lotusDefaultCalibrationAcknowledgedStyles).toEqual(["round"]);
  });

  it("uses saved account DIY values over a device's different local values", () => {
    const workspaceState = (selectedGoal: "diy" | "lotus" | "apax") => ({
      selectedGoal,
      diyMode: "stock-builder" as const,
      diyRecipe: { selectedRecipeId: null, handoff: null, plan: null },
      diyStockBuilder: null,
      lotusDrops: null,
      apaxLab: { recipeId: "apax-lab-tonik", batchMassG: "100" },
    });
    const baseline = serverData();
    const local = localData({
      diyConcentrateInputs: {
        concentrateWorkspaceMigrationVersion: 1,
        concentrateWorkspaceState: workspaceState("diy"),
      },
    });
    const remote = serverData({
      revision: 2,
      diyConcentrateInputs: {
        concentrateWorkspaceMigrationVersion: 1,
        concentrateWorkspaceState: workspaceState("apax"),
      },
    });

    expect(
      mergeAccountSyncWithRemote(baseline, local, remote)
        .diyConcentrateInputs?.concentrateWorkspaceState?.selectedGoal,
    ).toBe("apax");
  });

  it("seeds DIY inputs when the account has no saved values", () => {
    const workspaceState = {
      selectedGoal: "lotus" as const,
      diyMode: "stock-builder" as const,
      diyRecipe: { selectedRecipeId: null, handoff: null, plan: null },
      diyStockBuilder: null,
      lotusDrops: null,
      apaxLab: { recipeId: "apax-lab-tonik", batchMassG: "100" },
    };
    const local = localData({
      diyConcentrateInputs: {
        concentrateWorkspaceMigrationVersion: 1,
        concentrateWorkspaceState: workspaceState,
      },
    });

    expect(
      mergeAccountSyncWithRemote(serverData(), local, serverData())
        .diyConcentrateInputs?.concentrateWorkspaceState,
    ).toEqual(readConcentrateWorkspaceState(workspaceState));
  });

  it("keeps a local DIY edit when the cloud value has not changed since the baseline", () => {
    const workspaceState = (selectedGoal: "diy" | "lotus") => ({
      selectedGoal,
      diyMode: "stock-builder" as const,
      diyRecipe: { selectedRecipeId: null, handoff: null, plan: null },
      diyStockBuilder: null,
      lotusDrops: null,
      apaxLab: { recipeId: "apax-lab-tonik", batchMassG: "100" },
    });
    const baseline = serverData({
      diyConcentrateInputs: {
        concentrateWorkspaceMigrationVersion: 1,
        concentrateWorkspaceState: workspaceState("diy"),
      },
    });
    const local = localData({
      diyConcentrateInputs: {
        concentrateWorkspaceMigrationVersion: 1,
        concentrateWorkspaceState: workspaceState("lotus"),
      },
    });
    const remote = serverData({
      revision: 7,
      diyConcentrateInputs: {
        concentrateWorkspaceMigrationVersion: 1,
        concentrateWorkspaceState: workspaceState("diy"),
      },
    });

    expect(
      mergeAccountSyncWithRemote(baseline, local, remote)
        .diyConcentrateInputs?.concentrateWorkspaceState?.selectedGoal,
    ).toBe("lotus");
  });

  it("merges guest profiles into a first-device account cache by ID", () => {
    const account = localData({
      alchemistProfiles: [
        alchemistProfile("shared", "Account cache"),
        alchemistProfile("account-only", "Account profile"),
      ],
      diyConcentrateInputs: { desiredPpmInput: "700" },
    });
    const guest = localData({
      alchemistProfiles: [
        alchemistProfile("shared", "Guest copy"),
        alchemistProfile("guest-only", "Guest profile"),
      ],
      diyConcentrateInputs: { desiredPpmInput: "500" },
    });

    const merged = mergeFirstDeviceAccountData(account, guest);

    expect(merged.alchemistProfiles.map(profile => [profile.id, profile.name])).toEqual([
      ["shared", "Account cache"],
      ["guest-only", "Guest profile"],
      ["account-only", "Account profile"],
    ]);
    expect(merged.diyConcentrateInputs).toEqual({ desiredPpmInput: "700" });
  });
  it("deduplicates same-name, same-target profiles on first-device sync and keeps the account copy", () => {
    const accountCopy = {
      ...targetProfile("account-copy", "Version 38"),
      targets: { calcium: 100, magnesium: 20 },
      details: "Account profile",
    };
    const guestCopy = { ...accountCopy, id: "guest-copy", details: "Guest profile" };
    const merged = mergeFirstDeviceAccountData(
      localData({
        watermancerProfiles: [
          accountCopy,
          { ...accountCopy, id: "different-target", targets: { calcium: 101, magnesium: 20 } },
          { ...accountCopy, id: "different-name", name: "version 38" },
        ],
      }),
      localData({ watermancerProfiles: [guestCopy] }),
    );

    expect(merged.watermancerProfiles.map(profile => profile.id)).toEqual([
      "account-copy",
      "different-target",
      "different-name",
    ]);
    expect(merged.watermancerProfiles.find(profile => profile.id === "account-copy")?.details)
      .toBe("Account profile");
  });

  it("deduplicates same-name, same-target profiles on later sync and keeps the remote copy", () => {
    const localCopy = {
      ...targetProfile("local-copy", "Version 38"),
      targets: { calcium: 100 },
      details: "Local profile",
    };
    const remoteCopy = {
      ...localCopy,
      id: "remote-copy",
      targets: { calcium: 100 },
      details: "Account profile",
    };
    const merged = mergeAccountSyncWithRemote(
      serverData(),
      localData({
        watermancerProfiles: [
          localCopy,
          { ...localCopy, id: "different-target", targets: { calcium: 101 } },
          { ...localCopy, id: "different-name", name: "version 38" },
        ],
      }),
      serverData({ watermancerProfiles: [remoteCopy] }),
    );

    expect(merged.watermancerProfiles.map(profile => profile.id)).toEqual([
      "remote-copy",
      "different-target",
      "different-name",
    ]);
    expect(merged.watermancerProfiles[0]?.details).toBe("Account profile");
  });

  it("deduplicates a pending local profile against the account copy on conflict retry", () => {
    const baseline = serverData();
    const localCopy = {
      ...targetProfile("local-copy", "Version 38"),
      targets: { calcium: 100 },
      details: "Local profile",
    };
    const pending = mergeAccountSyncWithRemote(
      baseline,
      localData({
        watermancerProfiles: [
          localCopy,
          { ...localCopy, id: "different-target", targets: { calcium: 101 } },
        ],
      }),
      baseline,
    );
    const remoteCopy = {
      ...localCopy,
      id: "remote-copy",
      details: "Account profile",
    };
    const retried = mergeAccountSyncWithRemote(
      baseline,
      localData({ watermancerProfiles: pending.watermancerProfiles }),
      serverData({ watermancerProfiles: [remoteCopy] }),
    );

    expect(retried.watermancerProfiles.map(profile => profile.id)).toEqual([
      "remote-copy",
      "different-target",
    ]);
    expect(retried.watermancerProfiles[0]?.details).toBe("Account profile");
  });

  it("rebases deletions and edits made after the request snapshot over its response", () => {
    const removedProfile = targetProfile("removed-during-save", "Saved target");
    const keptProfile = targetProfile("kept", "Kept target");
    const remoteAddition = targetProfile("remote-addition", "Remote target");
    const lateLocalAddition = targetProfile("late-addition", "Late target");
    const workspaceState = (selectedGoal: "diy" | "lotus") => ({
      selectedGoal,
      diyMode: "stock-builder" as const,
      diyRecipe: { selectedRecipeId: null, handoff: null, plan: null },
      diyStockBuilder: null,
      lotusDrops: null,
      apaxLab: { recipeId: "apax-lab-tonik", batchMassG: "100" },
    });
    const inFlightLocal = localData({
      watermancerProfiles: [removedProfile, keptProfile],
      diyConcentrateInputs: {
        concentrateWorkspaceMigrationVersion: 1,
        concentrateWorkspaceState: workspaceState("diy"),
      },
    });
    const latestLocal = localData({
      watermancerProfiles: [keptProfile, lateLocalAddition],
      diyConcentrateInputs: {
        concentrateWorkspaceMigrationVersion: 1,
        concentrateWorkspaceState: workspaceState("lotus"),
      },
    });
    const response = serverData({
      watermancerProfiles: [removedProfile, keptProfile, remoteAddition],
      diyConcentrateInputs: {
        concentrateWorkspaceMigrationVersion: 1,
        concentrateWorkspaceState: workspaceState("diy"),
      },
    });

    const rebased = rebaseAccountSyncLocalChanges(inFlightLocal, latestLocal, response);

    expect(rebased.watermancerProfiles.map(profile => profile.id)).toEqual([
      "kept",
      "remote-addition",
      "late-addition",
    ]);
    expect(rebased.diyConcentrateInputs?.concentrateWorkspaceState?.selectedGoal).toBe("lotus");
  });

  it("compares target maps independent of key order but distinguishes missing targets from zero", () => {
    const profiles = deduplicateWatermancerProfiles([
      {
        ...targetProfile("first", "Version 38"),
        targets: { calcium: 100, magnesium: 0 },
      },
      {
        ...targetProfile("same-targets", "Version 38"),
        targets: { magnesium: 0, calcium: 100 },
      },
      {
        ...targetProfile("missing-magnesium", "Version 38"),
        targets: { calcium: 100 },
      },
    ]);

    expect(profiles.map(profile => profile.id)).toEqual(["first", "missing-magnesium"]);
  });

  it("keeps saved target selections attached to the surviving duplicate profile", () => {
    const previous = {
      ...targetProfile("local-copy", "Version 38"),
      details: "Local profile",
    };
    const survivor = {
      ...previous,
      id: "remote-copy",
      details: "Account profile",
    };

    expect(remapSavedWatermancerTargetSource(
      "saved:local-copy",
      [previous],
      [survivor],
    )).toBe("saved:remote-copy");
    expect(remapSavedWatermancerTargetSource(
      "recipe:local-copy",
      [previous],
      [survivor],
    )).toBe("recipe:remote-copy");
    expect(remapSavedWatermancerTargetSource(
      "saved:unrelated",
      [previous],
      [survivor],
    )).toBe("saved:unrelated");
  });

  it("merges independent tasting additions and keeps the latest edit by record ID", () => {
    const older = tastingRecord("shared-tasting", "2026-09-28T10:00:00.000Z", "local old");
    const newer = tastingRecord("shared-tasting", "2026-09-28T11:00:00.000Z", "remote new");
    const localOnly = tastingRecord("local-tasting", "2026-09-28T10:30:00.000Z");
    const remoteOnly = tastingRecord("remote-tasting", "2026-09-28T10:45:00.000Z");

    const merged = mergeAccountSyncWithRemote(
      emptyAccountSyncData(),
      localData({
        waterTastingCollection: { records: [older, localOnly], deletions: [] },
      }),
      serverData({ waterTastings: [newer, remoteOnly] }),
    );

    expect(merged.waterTastings.map(record => record.id).sort())
      .toEqual(["local-tasting", "remote-tasting", "shared-tasting"]);
    expect(merged.waterTastings.find(record => record.id === "shared-tasting")?.notes)
      .toBe("remote new");
  });

  it("keeps tombstones over stale offline records and lets a later edit supersede them", () => {
    const oldRecord = tastingRecord("deleted-tasting", "2026-09-28T10:00:00.000Z");
    const deletion = { id: oldRecord.id, deletedAt: "2026-09-28T11:00:00.000Z" };
    const deleted = mergeCoffeeGradeCollections(
      { records: [oldRecord], deletions: [] },
      { records: [], deletions: [deletion] },
    );
    expect(deleted).toEqual({ records: [], deletions: [deletion] });

    const laterEdit = tastingRecord("deleted-tasting", "2026-09-28T12:00:00.000Z", "edited later");
    const restored = mergeCoffeeGradeCollections(
      { records: [], deletions: [deletion] },
      { records: [laterEdit], deletions: [] },
    );
    expect(restored).toEqual({ records: [laterEdit], deletions: [] });
  });

  it("turns water tastings the account still holds into deletions and sends them back", () => {
    const grade = tastingRecord("coffee-grade", "2026-12-04T10:00:00.000Z");
    const oldTasting = {
      id: "water-tasting-old",
      profileSourceId: "saved:water",
      profileNameSnapshot: "Bright Water",
      coffee: {},
      descriptorIds: [],
      scoringVersion: 2 as const,
      descriptive: {},
      affective: { overall: 7 },
      createdAt: "2026-10-01T09:00:00.000Z",
      updatedAt: "2026-10-01T09:00:00.000Z",
    };
    const retired = { id: "water-tasting-old", deletedAt: "2026-12-04T00:00:00.000Z" };
    const remote = serverData({ revision: 3, waterTastings: [oldTasting, grade] });

    expect(accountSyncRemoteToLocal(remote).waterTastingCollection)
      .toEqual({ records: [grade], deletions: [retired] });

    const merged = mergeAccountSyncWithRemote(
      remote,
      localData({ waterTastingCollection: { records: [grade], deletions: [] } }),
      remote,
    );
    expect(merged.waterTastings).toEqual([grade]);
    expect(merged.waterTastingDeletions).toEqual([retired]);
  });

  it("merges guest tastings on first-device sign-in and rebases a deletion made in flight", () => {
    const accountRecord = tastingRecord("same-tasting", "2026-09-28T11:00:00.000Z", "account");
    const guestRecord = tastingRecord("same-tasting", "2026-09-28T10:00:00.000Z", "guest");
    const guestOnly = tastingRecord("guest-only", "2026-09-28T09:00:00.000Z");
    const firstDevice = mergeFirstDeviceAccountData(
      localData({ waterTastingCollection: { records: [accountRecord], deletions: [] } }),
      localData({ waterTastingCollection: { records: [guestRecord, guestOnly], deletions: [] } }),
    );
    expect(firstDevice.waterTastingCollection?.records.map(record => record.id).sort())
      .toEqual(["guest-only", "same-tasting"]);
    expect(firstDevice.waterTastingCollection?.records.find(record => record.id === "same-tasting")?.notes)
      .toBe("account");

    const deletion = { id: accountRecord.id, deletedAt: "2026-09-28T12:00:00.000Z" };
    const rebased = rebaseAccountSyncLocalChanges(
      localData({ waterTastingCollection: { records: [accountRecord], deletions: [] } }),
      localData({ waterTastingCollection: { records: [], deletions: [deletion] } }),
      serverData({ waterTastings: [accountRecord] }),
    );
    expect(rebased.waterTastings).toEqual([]);
    expect(rebased.waterTastingDeletions).toEqual([deletion]);
  });
});