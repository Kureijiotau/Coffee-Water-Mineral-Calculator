import { Router, type IRouter, type Request, type Response } from "express";
import { db, watersTable } from "@workspace/db";
import { desc, eq, inArray } from "drizzle-orm";
import { SHARED_WATERS } from "../data/sharedWaters";
import { findDuplicateWater } from "../lib/waterDuplicates";
import { HIDDEN_MARKER, catalogName, hiddenBuiltInNames } from "../lib/waterCatalogAdmin";

const router: IRouter = Router();
const PUBLIC_WATER_ION_LIMIT = 100_000;
// Let the CDN keep the public catalog for a minute and serve the last copy while it
// refreshes, so the community browser answers from the edge instead of the database.
const CATALOG_CACHE = "public, max-age=0, s-maxage=60, stale-while-revalidate=86400";
const FALLBACK_CACHE = "public, max-age=0, s-maxage=15";

function classifyDatabaseError(err: unknown): string {
  const code = typeof err === "object" && err !== null && "code" in err
    ? String((err as { code?: unknown }).code)
    : "";

  if (code === "42P01") return "DATABASE_TABLE_MISSING";
  if (code === "42703" || code === "42804" || code === "42883") {
    return "DATABASE_SCHEMA_MISMATCH";
  }
  if (code === "28P01" || code === "3D000") return "DATABASE_AUTH_FAILED";
  if (code === "42501") return "DATABASE_PERMISSION_DENIED";
  if (
    code.startsWith("08") ||
    code === "ENOTFOUND" ||
    code === "ECONNREFUSED" ||
    code === "ETIMEDOUT"
  ) {
    return "DATABASE_CONNECTION_FAILED";
  }

  return "DATABASE_QUERY_FAILED";
}

function getSafeDatabaseError(err: unknown): {
  code?: string;
  message?: string;
} {
  if (!err || typeof err !== "object") return {};

  const rawCode = "code" in err ? (err as { code?: unknown }).code : undefined;
  const rawMessage = "message" in err
    ? (err as { message?: unknown }).message
    : undefined;
  const code = typeof rawCode === "string" ? rawCode : undefined;
  const message = typeof rawMessage === "string"
    ? rawMessage
        .replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted-database-url]")
        .slice(0, 240)
    : undefined;

  return { code, message };
}

function normalizeWaterIons(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};

  return Object.fromEntries(
    Object.entries(value)
      .map(([key, rawValue]) => [key, Number(rawValue)] as const)
      .filter(([, parsed]) => Number.isFinite(parsed) && parsed >= 0),
  );
}

function publicWaterKey(name: string, ions: unknown): string {
  const normalizedName = name.trim().toLocaleLowerCase("tr-TR");
  const normalizedIons = Object.entries(normalizeWaterIons(ions))
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}:${value}`)
    .join("|");
  return `${normalizedName}::${normalizedIons}`;
}

function deduplicatePublicWaters<T extends { name: string; ions: unknown }>(waters: T[]): T[] {
  const seen = new Set<string>();
  return waters.filter(water => {
    const key = publicWaterKey(water.name, water.ions);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Shows one entry per water: when two entries are duplicates (same name, or the same
 * minerals under another name), the first stays unless the later one is more complete.
 */
function collapseDuplicateWaters<T extends { name: string; ions: unknown; metadata?: unknown }>(waters: T[]): T[] {
  const kept: Array<T & { ions: Record<string, number> }> = [];
  for (const water of waters) {
    const candidate = { ...water, ions: normalizeWaterIons(water.ions) };
    const duplicate = findDuplicateWater(candidate, kept);
    if (!duplicate) {
      kept.push(candidate);
    } else if (candidate.metadata && !duplicate.water.metadata) {
      kept[kept.indexOf(duplicate.water)] = candidate;
    }
  }
  return kept;
}

function parseWaterIons(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entries = Object.entries(value);
  if (entries.length === 0 || entries.length > 32) return null;

  const ions: Record<string, number> = {};
  for (const [key, rawValue] of entries) {
    if (!/^[a-z][a-z0-9_-]{0,31}$/i.test(key)) return null;
    const parsed = typeof rawValue === "number" ? rawValue : Number(rawValue);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > PUBLIC_WATER_ION_LIMIT) return null;
    ions[key] = parsed;
  }
  return ions;
}

function hasAdminDeleteAccess(req: Request): boolean {
  const configuredToken = process.env.COMMUNITY_WATERS_ADMIN_TOKEN;
  const suppliedToken = req.header("x-community-waters-admin-token");
  return Boolean(configuredToken && suppliedToken && suppliedToken === configuredToken);
}

/**
 * GET /api/waters
 * Returns all saved mineral water entries, newest first.
 */
router.get("/waters", async (_req: Request, res: Response) => {
  if (!db) {
    res.set("Cache-Control", CATALOG_CACHE);
    res.status(200).json({
      waters: collapseDuplicateWaters(deduplicatePublicWaters(SHARED_WATERS.filter(water => water.shared === "yes"))),
    });
    return;
  }

  try {
    const allRows = await db
      .select()
      .from(watersTable)
      .where(inArray(watersTable.shared, ["yes", HIDDEN_MARKER]))
      .orderBy(desc(watersTable.createdAt));
    // Built-in waters the owner hid or replaced in the /waters editor stay out of the catalog.
    const hiddenNames = hiddenBuiltInNames(allRows);
    const rows = allRows.filter(row => row.shared === "yes");
    const metadataByName = new Map(
      SHARED_WATERS
        .filter(water => water.metadata)
        .map(water => [catalogName(water.name), water.metadata]),
    );
    const enrichedRows = rows.map(row => {
      const metadata = metadataByName.get(catalogName(row.name));
      const ions = normalizeWaterIons(row.ions);
      return metadata ? { ...row, ions, metadata } : { ...row, ions };
    });
    const bundledWaters = SHARED_WATERS.filter(water => water.shared === "yes" && !hiddenNames.has(catalogName(water.name)));
    res.set("Cache-Control", CATALOG_CACHE);
    // Keep curated public waters available in production even when its
    // database is newly provisioned and has not been seeded from development.
    // Database rows come first so the live catalog remains authoritative for
    // user-submitted entries; identical bundled rows are removed below.
    res.status(200).json({
      waters: collapseDuplicateWaters(deduplicatePublicWaters([...enrichedRows, ...bundledWaters])),
    });
  } catch (err: any) {
    console.error("Error fetching waters:", err);
    console.error("Water database failure:", classifyDatabaseError(err), getSafeDatabaseError(err));
    // The public catalog is bundled with the API so a missing Vercel
    // production schema cannot break the calculator's water selector.
    res.set("Cache-Control", FALLBACK_CACHE);
    res.status(200).json({
      waters: deduplicatePublicWaters(SHARED_WATERS.filter(water => water.shared === "yes")),
      source: "bundled-fallback",
    });
  }
});

/**
 * POST /api/waters
 * Save a new mineral water entry (auto-called on scan).
 * Body: { name?: string, ions: Record<string, number>, shared: "yes" }
 */
router.post("/waters", async (req: Request, res: Response) => {
  try {
    if (!db) {
      res.status(503).json({
        error: "Community sharing is temporarily unavailable because the production database is not configured.",
      });
      return;
    }

    const { name, ions, shared } = req.body;
    const parsedIons = parseWaterIons(ions);
    if (!parsedIons) {
      res.status(400).json({ error: "Invalid 'ions' field" });
      return;
    }
    if (shared !== "yes") {
      res.status(400).json({ error: "Community water submissions must explicitly set shared to 'yes'" });
      return;
    }
    const waterName = typeof name === "string" ? name.trim().slice(0, 160) : "";

    // Turn away a water the catalog already has: the same name, or the same minerals
    // under another name (within a few ppm on hard waters).
    const existing = await db
      .select({ name: watersTable.name, ions: watersTable.ions })
      .from(watersTable)
      .where(eq(watersTable.shared, "yes"));
    const catalog = [
      ...existing.map(row => ({ name: row.name, ions: normalizeWaterIons(row.ions) })),
      ...SHARED_WATERS.filter(water => water.shared === "yes"),
    ];
    const duplicate = findDuplicateWater({ name: waterName, ions: parsedIons }, catalog);
    if (duplicate) {
      res.status(409).json({
        error: "This water is already in the community catalog.",
        existing: duplicate.water.name,
        reason: duplicate.reason,
      });
      return;
    }

    const [saved] = await db
      .insert(watersTable)
      .values({ name: waterName, ions: parsedIons, shared: "yes" })
      .returning();

    res.status(201).json({ water: saved });
  } catch (err: any) {
    console.error("Error saving water:", err);
    const code = classifyDatabaseError(err);
    console.error("Water database failure:", code, getSafeDatabaseError(err));
    res.status(503).json({
      error: "Community sharing is temporarily unavailable because the production database could not save this water.",
      code,
    });
  }
});

/**
 * DELETE /api/waters/:id
 * Remove a saved water entry.
 */
router.delete("/waters/:id", async (req: Request, res: Response) => {
  try {
    if (!db) {
      res.status(503).json({
        error: "Community water administration is unavailable because the production database is not configured.",
      });
      return;
    }

    if (!hasAdminDeleteAccess(req)) {
      res.status(403).json({ error: "Deleting community waters requires administrator access" });
      return;
    }
    const id = parseInt(String(req.params.id), 10);
    if (Number.isNaN(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    const deleted = await db
      .delete(watersTable)
      .where(eq(watersTable.id, id))
      .returning({ id: watersTable.id });
    if (deleted.length === 0) {
      res.status(404).json({ error: "Water not found" });
      return;
    }
    res.json({ ok: true });
  } catch (err: any) {
    console.error("Error deleting water:", err);
    const code = classifyDatabaseError(err);
    console.error("Water database failure:", code, getSafeDatabaseError(err));
    res.status(503).json({
      error: "Community water administration is temporarily unavailable because the production database could not complete this request.",
      code,
    });
  }
});

export default router;
