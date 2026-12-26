import { Router, type IRouter } from "express";
import { db, tasteFeedbackTable } from "@workspace/db";
import { checkTasteSubmission } from "../../../coffee-water-calculator/src/tasteFeedback";

const router: IRouter = Router();

// Guest submissions are write-only. Never return the row or log the payload.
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

export default router;
