import { date, index, integer, jsonb, pgTable, serial, text, timestamp, unique, varchar } from "drizzle-orm/pg-core";
import type { DreamScene } from "@/lib/scene/schema";

export const DREAM_STATUSES = ["queued", "processing", "ready", "failed"] as const;
export type DreamStatus = (typeof DREAM_STATUSES)[number];
export const VISIBILITIES = ["private", "unlisted", "public"] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export const dreams = pgTable(
  "dreams",
  {
    id: text("id").primaryKey(),
    /** sha256 of the creator's device cookie; stands in for an account until auth exists. */
    ownerHash: text("owner_hash").notNull(),
    userId: text("user_id"),
    rawText: text("raw_text").notNull(),
    language: varchar("language", { length: 2 }).notNull(),
    mood: text("mood"),
    visibility: text("visibility").$type<Visibility>().notNull().default("private"),
    status: text("status").$type<DreamStatus>().notNull().default("queued"),
    error: text("error"),
    dreamedAt: date("dreamed_at").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("dreams_owner_idx").on(t.ownerHash, t.createdAt),
    index("dreams_public_idx").on(t.visibility, t.createdAt),
  ],
);

export const dreamScenes = pgTable(
  "dream_scenes",
  {
    id: serial("id").primaryKey(),
    dreamId: text("dream_id")
      .notNull()
      .references(() => dreams.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    scene: jsonb("scene").$type<DreamScene>().notNull(),
    model: text("model").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("dream_scenes_version_uq").on(t.dreamId, t.version)],
);

export type DreamRow = typeof dreams.$inferSelect;
