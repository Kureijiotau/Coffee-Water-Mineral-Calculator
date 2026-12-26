import { jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Owner review only. Deliberately separate from public waters and account sync.
export const tasteFeedbackTable = pgTable("taste_feedback", {
  id: uuid("id").primaryKey(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
  name: text("recipe_name").notNull(),
  method: text("brew_method").notNull(),
  grinder: text("grinder").notNull(),
  roast: text("roast_level").notNull(),
  recipe: jsonb("recipe").notNull(),
  intensities: jsonb("intensities").notNull(),
  prediction: jsonb("prediction").notNull(),
  notes: text("notes"),
}).enableRLS();
