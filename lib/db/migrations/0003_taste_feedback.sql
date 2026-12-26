-- Run with the database owner role used by the server. No client read policy.
CREATE TABLE "taste_feedback" (
  "id" uuid PRIMARY KEY,
  "submitted_at" timestamptz DEFAULT now() NOT NULL,
  "recipe_name" text NOT NULL,
  "brew_method" text NOT NULL,
  "grinder" text NOT NULL,
  "roast_level" text NOT NULL,
  "recipe" jsonb NOT NULL,
  "intensities" jsonb NOT NULL,
  "prediction" jsonb NOT NULL,
  "notes" text
);
REVOKE ALL ON "taste_feedback" FROM PUBLIC;
ALTER TABLE "taste_feedback" ENABLE ROW LEVEL SECURITY;
