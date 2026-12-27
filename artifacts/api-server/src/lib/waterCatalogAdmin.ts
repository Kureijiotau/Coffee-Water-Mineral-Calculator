/**
 * The owner's water editor (/waters, owner 2026-12-27). The public catalog is the database's shared
 * rows plus the built-in list in data/sharedWaters.ts. Built-in waters can't be changed in place, so
 * the editor hides one with a database marker row (shared = "hidden", same name) and, for an edit,
 * adds the edited copy as a normal shared row.
 */
export const HIDDEN_MARKER = "hidden";

export type CatalogRow = { id: number; name: string; ions: unknown; shared: string; createdAt: Date | string };
export type BuiltInWater = { id: number; name: string; ions: Record<string, number>; metadata?: Record<string, number | undefined>; shared: string; createdAt: string };

export type EditorWater = {
  key: string;
  source: "database" | "built-in";
  /** Database id; for a hidden built-in water, the id of its marker row (deleting it restores the water). */
  id: number | null;
  name: string;
  ions: Record<string, number>;
  metadata?: Record<string, number | undefined>;
  status: "live" | "hidden" | "not-shared";
  createdAt: string;
};

/** Same comparison the catalog uses for names. */
export function catalogName(name: string): string {
  return name
    .replace(/\s+—\s+madensulari\.com\s*$/i, "")
    .trim()
    .toLocaleLowerCase("tr-TR");
}

export function cleanIons(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value)
      .map(([key, raw]) => [key, Number(raw)] as const)
      .filter(([, parsed]) => Number.isFinite(parsed) && parsed >= 0),
  );
}

/** Marker rows by the name they hide. */
export function hiddenBuiltInNames(rows: CatalogRow[]): Map<string, number> {
  return new Map(rows.filter(row => row.shared === HIDDEN_MARKER).map(row => [catalogName(row.name), row.id]));
}

/** Every water the editor lists: database rows first (newest first), then the built-in list. */
export function buildEditorList(rows: CatalogRow[], builtIn: BuiltInWater[]): EditorWater[] {
  const hidden = hiddenBuiltInNames(rows);
  const database: EditorWater[] = rows
    .filter(row => row.shared !== HIDDEN_MARKER)
    .map(row => ({
      key: `db-${row.id}`,
      source: "database",
      id: row.id,
      name: row.name,
      ions: cleanIons(row.ions),
      status: row.shared === "yes" ? "live" : "not-shared",
      createdAt: new Date(row.createdAt).toISOString(),
    }));
  const builtInEntries: EditorWater[] = builtIn
    .filter(water => water.shared === "yes")
    .map(water => {
      const markerId = hidden.get(catalogName(water.name));
      return {
        key: `built-in-${water.id}`,
        source: "built-in",
        id: markerId ?? null,
        name: water.name,
        ions: water.ions,
        ...(water.metadata ? { metadata: water.metadata } : {}),
        status: markerId === undefined ? "live" : "hidden",
        createdAt: water.createdAt,
      };
    });
  return [...database, ...builtInEntries];
}
