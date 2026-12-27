import { createHash, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";

/**
 * The owner's key for the hidden pages (/inbox, /waters). It lives only in the server's
 * TASTE_FEEDBACK_ADMIN_KEY setting; with no key, or a short one, nobody gets in.
 */
const MIN_KEY_LENGTH = 20;
const digest = (value: string) => createHash("sha256").update(value).digest();

/** Answers the request itself and returns false when the key is missing or wrong. */
export function requireAdminKey(req: Request, res: Response): boolean {
  res.set("Cache-Control", "no-store");
  const key = process.env.TASTE_FEEDBACK_ADMIN_KEY ?? "";
  if (key.length < MIN_KEY_LENGTH) {
    res.status(503).json({ error: "The owner key isn't set up on the server yet." });
    return false;
  }
  const given = (req.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  // Equal-length digests keep the comparison constant-time whatever was typed.
  if (!timingSafeEqual(digest(given), digest(key))) {
    res.status(401).json({ error: "Wrong key." });
    return false;
  }
  return true;
}
