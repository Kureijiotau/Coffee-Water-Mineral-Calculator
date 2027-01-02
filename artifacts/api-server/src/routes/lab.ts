import { createHash, timingSafeEqual } from "node:crypto";
import { Router, type IRouter } from "express";
import seyDial from "../data/lab/sey-sweetness-dial.html";
import calciteCard from "../data/lab/calcite-out-card.html";
import tasteDials from "../data/lab/four-taste-dials.html";
import khGhDial from "../data/lab/kh-gh-dial.html";
import ionShapes from "../data/lab/ion-shapes.html";
import coconutDrops from "../data/lab/coconut-water-drops.html";

// The owner's tools for the hidden /lab page (owner, 2026-12-29; docs/decisions/lab-page.md). They live here, not
// in the public app, and are served only to a request carrying the password in the server's LAB_PASSWORD setting.
// With no password set, nobody gets in. Never put the password in the repo.
const TOOLS: Record<string, string> = {
  "sey-dial": seyDial,
  "calcite-card": calciteCard,
  "taste-dials": tasteDials,
  "khgh-dial": khGhDial,
  "ion-shapes": ionShapes,
  "coconut-drops": coconutDrops,
};
const digest = (value: string) => createHash("sha256").update(value).digest();

const router: IRouter = Router();

router.get("/lab/:tool", (req, res) => {
  res.set("Cache-Control", "no-store");
  const password = (process.env.LAB_PASSWORD ?? "").trim();
  if (!password) {
    res.status(503).json({ error: "The lab password isn't set up on the server yet." });
    return;
  }
  const given = (req.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  // Equal-length digests keep the comparison constant-time whatever was typed.
  if (!timingSafeEqual(digest(given), digest(password))) {
    res.status(401).json({ error: "Wrong password." });
    return;
  }
  const html = Object.hasOwn(TOOLS, req.params.tool) ? TOOLS[req.params.tool] : undefined;
  if (!html) {
    res.status(404).json({ error: "No such tool." });
    return;
  }
  res.json({ html });
});

export default router;
