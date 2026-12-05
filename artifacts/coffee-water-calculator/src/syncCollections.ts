/** A synced record: newest `updatedAt` wins. */
export type TimestampedRecord = { id: string; updatedAt: string };

/** Marks a record as deleted so the deletion spreads through sync. */
export type DeletionMarker = { id: string; deletedAt: string };

export type SyncedCollection<T extends TimestampedRecord> = {
  records: T[];
  deletions: DeletionMarker[];
};

/**
 * Merge two copies of a synced collection record by record. The newest change
 * wins; on a tie a deletion beats a record, and otherwise the larger JSON wins
 * so every device settles on the same copy.
 */
export function mergeSyncedCollections<T extends TimestampedRecord>(
  first: SyncedCollection<T>,
  second: SyncedCollection<T>,
): SyncedCollection<T> {
  type Change =
    | { kind: 'record'; timestamp: number; value: T }
    | { kind: 'deletion'; timestamp: number; value: DeletionMarker };

  const changes = new Map<string, Change>();
  const consider = (id: string, candidate: Change) => {
    const current = changes.get(id);
    const candidateIsDeletion = candidate.kind === 'deletion';
    const currentIsDeletion = current?.kind === 'deletion';
    const candidateJson = JSON.stringify(candidate.value);
    const currentJson = current ? JSON.stringify(current.value) : '';
    if (
      !current
      || candidate.timestamp > current.timestamp
      || (candidate.timestamp === current.timestamp && candidateIsDeletion && !currentIsDeletion)
      || (candidate.timestamp === current.timestamp
        && candidate.kind === current.kind
        && candidateJson > currentJson)
    ) {
      changes.set(id, candidate);
    }
  };

  for (const collection of [first, second]) {
    for (const record of collection.records) {
      consider(record.id, { kind: 'record', timestamp: Date.parse(record.updatedAt), value: record });
    }
    for (const deletion of collection.deletions) {
      consider(deletion.id, { kind: 'deletion', timestamp: Date.parse(deletion.deletedAt), value: deletion });
    }
  }

  const records: T[] = [];
  const deletions: DeletionMarker[] = [];
  for (const change of changes.values()) {
    if (change.kind === 'record') records.push(change.value);
    else deletions.push(change.value);
  }
  records.sort((a, b) => a.id.localeCompare(b.id));
  deletions.sort((a, b) => a.id.localeCompare(b.id));
  return { records, deletions };
}

/** A deletion dated after the record's last edit, so it always wins the merge. */
export function deletionMarkerFor(record: TimestampedRecord, now: Date = new Date()): DeletionMarker {
  const editedAt = Date.parse(record.updatedAt);
  const at = Number.isFinite(editedAt) ? Math.max(now.getTime(), editedAt + 1) : now.getTime();
  return { id: record.id, deletedAt: new Date(at).toISOString() };
}

export function isDeletionMarker(value: unknown): value is DeletionMarker {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const marker = value as Record<string, unknown>;
  return typeof marker.id === 'string' && marker.id.length > 0 && marker.id.length <= 200
    && typeof marker.deletedAt === 'string' && Number.isFinite(Date.parse(marker.deletedAt));
}
