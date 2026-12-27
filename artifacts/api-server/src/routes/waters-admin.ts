import { Router, type IRouter } from "express";
import { db, watersTable } from "@workspace/db";
import { and, desc, eq, ne } from "drizzle-orm";
import { SHARED_WATERS } from "../data/sharedWaters";
import { requireAdminKey } from "../lib/adminKey";
import { HIDDEN_MARKER, buildEditorList, catalogName } from "../lib/waterCatalogAdmin";

// The owner's water editor behind the hidden /waters page (docs/decisions/water-editor.md).
const router: IRouter = Router();
const ION_LIMIT = 100_000;

function parseName(value: unknown): string | null {
  const name = typeof value === "string" ? value.trim().slice(0, 160) : "";
  return name ? name : null;
}

function parseIons(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entries = Object.entries(value);
  if (entries.length === 0 || entries.length > 32) return null;
  const ions: Record<string, number> = {};
  for (const [key, raw] of entries) {
    if (!/^[a-z][a-z0-9_-]{0,31}$/i.test(key)) return null;
    const parsed = typeof raw === "number" ? raw : Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > ION_LIMIT) return null;
    ions[key] = parsed;
  }
  return ions;
}

function parseId(value: unknown): number | null {
  const id = Number.parseInt(String(value), 10);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

const unavailable = { error: "The water database is unavailable." };

/** GET /api/waters-admin — every water, database and built-in, with its state. */
router.get("/waters-admin", async (req, res) => {
  if (!requireAdminKey(req, res)) return;
  if (!db) { res.status(503).json(unavailable); return; }
  try {
    const rows = await db.select().from(watersTable).orderBy(desc(watersTable.createdAt));
    res.json({ waters: buildEditorList(rows, SHARED_WATERS) });
  } catch {
    res.status(503).json(unavailable);
  }
});

/**
 * POST /api/waters-admin — add a water: { name, ions, replaces? }. With replaces (the name of a
 * built-in water being edited), that built-in water is hidden so the edited copy takes its place.
 */
router.post("/waters-admin", async (req, res) => {
  if (!requireAdminKey(req, res)) return;
  if (!db) { res.status(503).json(unavailable); return; }
  const name = parseName(req.body?.name);
  const ions = parseIons(req.body?.ions);
  if (!name || !ions) { res.status(400).json({ error: "A name and at least one mineral are needed." }); return; }
  const replaces = parseName(req.body?.replaces);
  try {
    if (replaces && SHARED_WATERS.some(water => catalogName(water.name) === catalogName(replaces))) {
      const markers = await db.select({ id: watersTable.id, name: watersTable.name }).from(watersTable).where(eq(watersTable.shared, HIDDEN_MARKER));
      if (!markers.some(marker => catalogName(marker.name) === catalogName(replaces))) {
        await db.insert(watersTable).values({ name: replaces, ions: {}, shared: HIDDEN_MARKER });
      }
    }
    const [saved] = await db.insert(watersTable).values({ name, ions, shared: "yes" }).returning();
    res.status(201).json({ water: saved });
  } catch {
    res.status(503).json(unavailable);
  }
});

/** POST /api/waters-admin/hide — hide a built-in water: { name }. */
router.post("/waters-admin/hide", async (req, res) => {
  if (!requireAdminKey(req, res)) return;
  if (!db) { res.status(503).json(unavailable); return; }
  const name = parseName(req.body?.name);
  if (!name || !SHARED_WATERS.some(water => catalogName(water.name) === catalogName(name))) {
    res.status(400).json({ error: "That isn't a built-in water." });
    return;
  }
  try {
    const markers = await db.select({ id: watersTable.id, name: watersTable.name }).from(watersTable).where(eq(watersTable.shared, HIDDEN_MARKER));
    const existing = markers.find(marker => catalogName(marker.name) === catalogName(name));
    if (existing) { res.json({ id: existing.id }); return; }
    const [marker] = await db.insert(watersTable).values({ name, ions: {}, shared: HIDDEN_MARKER }).returning({ id: watersTable.id });
    res.status(201).json({ id: marker.id });
  } catch {
    res.status(503).json(unavailable);
  }
});

/** PUT /api/waters-admin/:id — change a database water: { name, ions, shared? }. */
router.put("/waters-admin/:id", async (req, res) => {
  if (!requireAdminKey(req, res)) return;
  if (!db) { res.status(503).json(unavailable); return; }
  const id = parseId(req.params.id);
  const name = parseName(req.body?.name);
  const ions = parseIons(req.body?.ions);
  const shared = req.body?.shared === "no" ? "no" : "yes";
  if (!id || !name || !ions) { res.status(400).json({ error: "A name and at least one mineral are needed." }); return; }
  try {
    const [saved] = await db.update(watersTable).set({ name, ions, shared })
      .where(and(eq(watersTable.id, id), ne(watersTable.shared, HIDDEN_MARKER))).returning();
    if (!saved) { res.status(404).json({ error: "Water not found." }); return; }
    res.json({ water: saved });
  } catch {
    res.status(503).json(unavailable);
  }
});

/** DELETE /api/waters-admin/:id — delete a database water, or a marker row (which restores its built-in water). */
router.delete("/waters-admin/:id", async (req, res) => {
  if (!requireAdminKey(req, res)) return;
  if (!db) { res.status(503).json(unavailable); return; }
  const id = parseId(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid id." }); return; }
  try {
    const deleted = await db.delete(watersTable).where(eq(watersTable.id, id)).returning({ id: watersTable.id });
    if (deleted.length === 0) { res.status(404).json({ error: "Water not found." }); return; }
    res.json({ ok: true });
  } catch {
    res.status(503).json(unavailable);
  }
});

export default router;
