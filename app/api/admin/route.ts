import { and, desc, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { admins, auditLog, contentItems, prayerRequests } from "@/db/schema";
import { getAdminSession, isConfiguredOwner, requirePermission } from "@/lib/auth";
import { archiveExpiredEvents } from "@/lib/content";
import { BODY_LIMITS, readJson, requestErrorResponse, requireSameOrigin } from "@/lib/request-security.mjs";
import { cleanupRateLimits, rateLimitResponse, reserveRateLimit } from "@/lib/rate-limit";

const contentSchema = z.object({
  id: z.string().uuid().optional(),
  kind: z.enum(["event", "news"]),
  title: z.string().trim().min(2).max(160),
  summary: z.string().trim().max(500).default(""),
  body: z.string().trim().max(10000).default(""),
  imageUrl: z.string().trim().max(1000).nullable().optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  location: z.string().trim().max(240).default("Дім молитви, вул. Київська, 16-А"),
  youtubeUrl: z.string().trim().max(1000).nullable().optional(),
  replacesSlot: z.enum(["thursday", "saturday", "sunday_morning", "sunday_evening"]).nullable().optional(),
  status: z.enum(["draft", "published", "hidden", "archived"]),
  pinned: z.boolean().default(false),
  publishFrom: z.string().datetime().nullable().optional(),
  publishUntil: z.string().datetime().nullable().optional(),
});

const roleSchema = z.enum(["owner", "pastor", "editor", "prayer"]);
const contentStatusSchema = z.enum(["draft", "published", "hidden", "archived"]);
const prayerStatusSchema = z.enum(["new", "read", "praying", "completed", "archived"]);

async function logAction(actorEmail: string, action: string, entityType: string, entityId: string, details = "") {
  await getDb().insert(auditLog).values({
    id: crypto.randomUUID(),
    actorEmail,
    action,
    entityType,
    entityId,
    details: details.slice(0, 1000),
  });
}

function forbidden() {
  return Response.json({ error: "Недостатньо прав для цієї дії." }, { status: 403 });
}

function cleanUrl(value: string | null | undefined) {
  if (!value) return null;
  if (value.startsWith("/media/") || value.startsWith("/assets/")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const session = await getAdminSession(request.headers);
  if (!session) return Response.json({ error: "Потрібна авторизація." }, { status: 401 });

  if (!(await reserveRateLimit("admin.read", session.email, 120, 60))) return rateLimitResponse(60);

  await archiveExpiredEvents();
  // Retain short-lived abuse counters for at most two days; only trusted admin reads maintain them.
  await cleanupRateLimits();
  const db = getDb();
  const [content, prayers, users, audit] = await Promise.all([
    db.select().from(contentItems).orderBy(desc(contentItems.pinned), desc(contentItems.startsAt), desc(contentItems.createdAt)),
    session.canViewPrayer
      ? db.select().from(prayerRequests).orderBy(desc(prayerRequests.createdAt)).limit(250)
      : Promise.resolve([]),
    session.canManageAdmins
      ? db.select().from(admins).orderBy(desc(admins.active), desc(admins.createdAt))
      : Promise.resolve([]),
    session.canManageAdmins
      ? db.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(80)
      : Promise.resolve([]),
  ]);

  return Response.json({ session, content, prayers, users, audit });
}

export async function POST(request: Request) {
  const session = await getAdminSession(request.headers);
  if (!session) return Response.json({ error: "Потрібна авторизація." }, { status: 401 });

  try {
    requireSameOrigin(request);
    if (!(await reserveRateLimit("admin.write", session.email, 30, 60))) return rateLimitResponse(60);
    const payload = z.record(z.string(), z.unknown()).parse(await readJson(request, BODY_LIMITS.admin));
    const action = String(payload.action || "");
    const db = getDb();
    const now = new Date().toISOString();

    if (action === "content.save") {
      if (!requirePermission(session, "content")) return forbidden();
      const data = contentSchema.parse(payload.item);
      if (data.kind === "event" && !data.startsAt) {
        return Response.json({ error: "Для події потрібно вказати дату й час." }, { status: 400 });
      }
      if (data.startsAt && data.endsAt && data.endsAt < data.startsAt) {
        return Response.json({ error: "Час завершення не може бути раніше початку." }, { status: 400 });
      }

      const id = data.id || crypto.randomUUID();
      const values = {
        kind: data.kind,
        title: data.title,
        summary: data.summary,
        body: data.body,
        imageUrl: cleanUrl(data.imageUrl),
        startsAt: data.kind === "event" ? data.startsAt || null : null,
        endsAt: data.kind === "event" ? data.endsAt || data.startsAt || null : null,
        location: data.location,
        youtubeUrl: cleanUrl(data.youtubeUrl),
        replacesSlot: data.kind === "event" ? data.replacesSlot || null : null,
        status: data.status,
        pinned: data.pinned,
        publishFrom: data.publishFrom || null,
        publishUntil: data.publishUntil || null,
        updatedBy: session.email,
        updatedAt: now,
      };

      if (data.id) {
        await db.update(contentItems).set(values).where(eq(contentItems.id, id));
      } else {
        await db.insert(contentItems).values({ id, ...values, createdBy: session.email, createdAt: now });
      }
      await logAction(session.email, data.id ? "update" : "create", "content", id, `${data.kind}: ${data.title}`);
      return Response.json({ ok: true, id });
    }

    if (action === "content.status") {
      if (!requirePermission(session, "content")) return forbidden();
      const id = z.string().uuid().parse(payload.id);
      const status = contentStatusSchema.parse(payload.status);
      await db.update(contentItems).set({ status, updatedBy: session.email, updatedAt: now }).where(eq(contentItems.id, id));
      await logAction(session.email, `status:${status}`, "content", id);
      return Response.json({ ok: true });
    }

    if (action === "content.delete") {
      if (!session.canManageAdmins) return forbidden();
      const id = z.string().uuid().parse(payload.id);
      await db.delete(contentItems).where(eq(contentItems.id, id));
      await logAction(session.email, "delete", "content", id);
      return Response.json({ ok: true });
    }

    if (action === "prayer.status") {
      if (!requirePermission(session, "prayer")) return forbidden();
      const id = z.string().uuid().parse(payload.id);
      const status = prayerStatusSchema.parse(payload.status);
      await db.update(prayerRequests).set({ status, updatedAt: now }).where(eq(prayerRequests.id, id));
      await logAction(session.email, `status:${status}`, "prayer", id);
      return Response.json({ ok: true });
    }

    if (action === "prayer.delete") {
      if (!requirePermission(session, "prayer")) return forbidden();
      const id = z.string().uuid().parse(payload.id);
      await db.delete(prayerRequests).where(eq(prayerRequests.id, id));
      await logAction(session.email, "delete", "prayer", id);
      return Response.json({ ok: true });
    }

    if (action === "admin.save") {
      if (!requirePermission(session, "admins")) return forbidden();
      const email = z.string().trim().email().max(240).parse(payload.email).toLowerCase();
      const name = z.string().trim().max(120).parse(payload.name || "");
      const role = roleSchema.parse(payload.role);
      const active = z.boolean().parse(payload.active ?? true);
      const existing = await db.select().from(admins).where(eq(admins.email, email)).limit(1);
      if ((email === session.email || isConfiguredOwner(email)) && (role !== "owner" || !active)) {
        return Response.json({ error: "Не можна вимкнути або понизити власний активний доступ." }, { status: 400 });
      }
      if (existing[0]?.role === "owner" && (role !== "owner" || !active)) {
        const others = await db.select({ id: admins.id }).from(admins)
          .where(and(eq(admins.role, "owner"), eq(admins.active, true), ne(admins.id, existing[0].id))).limit(1);
        if (!others.length) return Response.json({ error: "Потрібен щонайменше один активний власник." }, { status: 400 });
      }
      const id = existing[0]?.id || crypto.randomUUID();
      await db
        .insert(admins)
        .values({ id, email, name, role, active, createdAt: now, updatedAt: now })
        .onConflictDoUpdate({ target: admins.email, set: { name, role, active, updatedAt: now } });
      await logAction(session.email, existing.length ? "update" : "create", "admin", id, `${email} · ${role}`);
      return Response.json({ ok: true, id });
    }

    if (action === "admin.delete") {
      if (!requirePermission(session, "admins")) return forbidden();
      const id = z.string().uuid().parse(payload.id);
      const [target] = await db.select().from(admins).where(eq(admins.id, id)).limit(1);
      if (!target) return Response.json({ error: "Користувача не знайдено." }, { status: 404 });
      if (target.email === session.email || isConfiguredOwner(target.email)) {
        return Response.json({ error: "Не можна видалити власний активний доступ." }, { status: 400 });
      }
      if (target.role === "owner") {
        const otherOwners = await db
          .select({ id: admins.id })
          .from(admins)
          .where(and(eq(admins.role, "owner"), eq(admins.active, true), ne(admins.id, id)))
          .limit(1);
        if (!otherOwners.length) {
          return Response.json({ error: "Потрібен щонайменше один активний власник." }, { status: 400 });
        }
      }
      await db.delete(admins).where(eq(admins.id, id));
      await logAction(session.email, "delete", "admin", id, target.email);
      return Response.json({ ok: true });
    }

    return Response.json({ error: "Невідома дія." }, { status: 400 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: "Перевірте заповнені поля.", issues: error.issues }, { status: 400 });
    }
    return requestErrorResponse(error);
  }
}
