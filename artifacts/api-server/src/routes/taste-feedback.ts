import { createHash, timingSafeEqual } from "node:crypto";
import { Router, type IRouter } from "express";
import { db, tasteFeedbackTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { checkTasteSubmission } from "../../../coffee-water-calculator/src/tasteFeedback";

const router: IRouter = Router();

// Guests can only write. Never echo a row back to a submitter or log the payload.
router.post("/taste-feedback", async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!req.is("application/json")) {
    res.sendStatus(415);
    return;
  }
  const submission = checkTasteSubmission(req.body);
  if (!submission.ok) {
    res.status(400).json({ error: submission.error });
    return;
  }
  if (!db) {
    res.status(503).json({ error: "Feedback is unavailable." });
    return;
  }
  try {
    // Retrying after a lost response must not count a cup twice.
    await db.insert(tasteFeedbackTable).values(submission.value).onConflictDoNothing();
    res.sendStatus(204);
  } catch {
    res.status(503).json({ error: "Feedback is unavailable." });
  }
});

// Owner-only reading for the hidden /inbox page (owner, 2026-12-27). The key lives only in the
// server's TASTE_FEEDBACK_ADMIN_KEY setting; with no key, or a short one, nobody can read.
const MIN_KEY_LENGTH = 20;
const digest = (value: string) => createHash("sha256").update(value).digest();

router.get("/taste-feedback", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const key = process.env.TASTE_FEEDBACK_ADMIN_KEY ?? "";
  if (key.length < MIN_KEY_LENGTH) {
    res.status(503).json({ error: "The inbox key isn't set up on the server yet." });
    return;
  }
  const given = (req.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  // Equal-length digests keep the comparison constant-time whatever was typed.
  if (!timingSafeEqual(digest(given), digest(key))) {
    res.status(401).json({ error: "Wrong key." });
    return;
  }
  if (!db) {
    res.status(503).json({ error: "Feedback is unavailable." });
    return;
  }
  try {
    const rows = await db.select().from(tasteFeedbackTable).orderBy(desc(tasteFeedbackTable.submittedAt)).limit(500);
    res.json({ submissions: rows });
  } catch {
    res.status(503).json({ error: "Feedback is unavailable." });
  }
});

export default router;
