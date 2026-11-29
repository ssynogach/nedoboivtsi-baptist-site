import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const admins = sqliteTable("admins", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull().default(""),
  role: text("role", { enum: ["owner", "pastor", "editor", "prayer"] })
    .notNull()
    .default("pastor"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const contentItems = sqliteTable(
  "content_items",
  {
    id: text("id").primaryKey(),
    kind: text("kind", { enum: ["event", "news"] }).notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    body: text("body").notNull().default(""),
    imageUrl: text("image_url"),
    startsAt: text("starts_at"),
    endsAt: text("ends_at"),
    location: text("location").notNull().default("Дім молитви, вул. Київська, 16-А"),
    youtubeUrl: text("youtube_url"),
    replacesSlot: text("replaces_slot", {
      enum: ["thursday", "saturday", "sunday_morning", "sunday_evening"],
    }),
    status: text("status", { enum: ["draft", "published", "hidden", "archived"] })
      .notNull()
      .default("draft"),
    pinned: integer("pinned", { mode: "boolean" }).notNull().default(false),
    publishFrom: text("publish_from"),
    publishUntil: text("publish_until"),
    createdBy: text("created_by").notNull(),
    updatedBy: text("updated_by").notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("content_status_idx").on(table.status),
    index("content_starts_at_idx").on(table.startsAt),
    index("content_kind_idx").on(table.kind),
  ],
);

export const prayerRequests = sqliteTable(
  "prayer_requests",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull().default(""),
    contact: text("contact").notNull().default(""),
    message: text("message").notNull(),
    confidential: integer("confidential", { mode: "boolean" }).notNull().default(false),
    consent: integer("consent", { mode: "boolean" }).notNull().default(false),
    status: text("status", { enum: ["new", "read", "praying", "completed", "archived"] })
      .notNull()
      .default("new"),
    notificationStatus: text("notification_status", { enum: ["pending", "sent", "failed", "disabled"] })
      .notNull()
      .default("pending"),
    notificationError: text("notification_error"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("prayer_status_idx").on(table.status),
    index("prayer_created_at_idx").on(table.createdAt),
  ],
);

export const submissionLimits = sqliteTable(
  "submission_limits",
  {
    id: text("id").primaryKey(),
    fingerprint: text("fingerprint").notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("submission_fingerprint_idx").on(table.fingerprint, table.createdAt)],
);

export const auditLog = sqliteTable(
  "audit_log",
  {
    id: text("id").primaryKey(),
    actorEmail: text("actor_email").notNull(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    details: text("details").notNull().default(""),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("audit_created_at_idx").on(table.createdAt)],
);
