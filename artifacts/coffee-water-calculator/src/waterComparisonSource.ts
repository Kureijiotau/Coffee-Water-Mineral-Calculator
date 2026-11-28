import type { BrewerSaltGroupId } from './brewerSaltGroups';
import type { SALTS } from './waterData';
// Moved out of App.tsx unchanged; see the commit history there for earlier changes.
import { type WaterMetadata } from '@/localWaters';

export type WaterComparisonSource = {
  key: string;
  name: string;
  ions: Record<string, number>;
  databaseId?: number;
  metadata?: WaterMetadata;
};

/** One row of the Brewer/Alchemist salt table: a group heading or a salt. */
export type SaltTableEntry =
  | { kind: 'group'; id: BrewerSaltGroupId; label: string }
  | {
    kind: 'salt';
    salt: typeof SALTS[number];
    index: number;
    groupId: BrewerSaltGroupId | null;
    contributesToKh: boolean;
  };
