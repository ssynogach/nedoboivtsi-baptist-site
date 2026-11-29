import { env } from "cloudflare:workers";
import { and, count, eq, gte, lt } from "drizzle-orm";
import { getDb } from "@/db";
import { prayerRequests, submissionLimits } from "@/db/schema";

const MAX_REQUESTS_PER_HOUR = 5;

function clean(value: FormDataEntryValue | null, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;")
    .replaceAll("\n", "<br>");
}

async function fingerprint(request: Request) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const salt = env.PRAYER_RATE_SALT || "nedoboivtsi-prayer-rate-v1";
  const bytes = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function verifyTurnstile(token: string, request: Request) {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;

  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      secret: env.TURNSTILE_SECRET_KEY,
      response: token,
      remoteip: request.headers.get("cf-connecting-ip") || "",
    }),
  });
  const result = (await response.json()) as { success?: boolean };
  return result.success === true;
}

async function sendNotification(input: {
  id: string;
  name: string;
  contact: string;
  message: string;
  confidential: boolean;
}) {
  if (!env.RESEND_API_KEY) {
    return { status: "disabled" as const, error: null };
  }

  const to = env.PRAYER_TO_EMAIL || "exb.nedoboivtci@gmail.com";
  const from = env.PRAYER_FROM_EMAIL || "Молитовні прохання <prayer@nedoboivtsi-baptist.org>";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: input.confidential ? "Конфіденційне молитовне прохання" : "Нове молитовне прохання",
      html: `<h2>Нове молитовне прохання</h2>
        <p><strong>Ім’я:</strong> ${escapeHtml(input.name || "Не вказано")}</p>
        <p><strong>Контакт:</strong> ${escapeHtml(input.contact || "Не вказано")}</p>
        <p><strong>Конфіденційно:</strong> ${input.confidential ? "Так" : "Ні"}</p>
        <p><strong>Текст:</strong><br>${escapeHtml(input.message)}</p>
        <p><small>Номер у базі: ${input.id}</small></p>`,
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    return { status: "failed" as const, error: detail.slice(0, 500) };
  }
  return { status: "sent" as const, error: null };
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    if (clean(form.get("website"), 200)) {
      return Response.json({ ok: true }, { status: 201 });
    }

    const name = clean(form.get("name"), 120);
    const contact = clean(form.get("contact"), 180);
    const message = clean(form.get("message"), 5000);
    const confidential = form.get("confidential") === "on";
    const consent = form.get("consent") === "on";
    const turnstileToken = clean(form.get("cf-turnstile-response"), 2048);

    if (message.length < 10) {
      return Response.json({ error: "Напишіть молитовне прохання щонайменше з 10 символів." }, { status: 400 });
    }
    if (!consent) {
      return Response.json({ error: "Потрібна згода на обробку повідомлення." }, { status: 400 });
    }
    if (!(await verifyTurnstile(turnstileToken, request))) {
      return Response.json({ error: "Не вдалося пройти перевірку безпеки." }, { status: 400 });
    }

    const db = getDb();
    const key = await fingerprint(request);
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const [{ value }] = await db
      .select({ value: count() })
      .from(submissionLimits)
      .where(and(eq(submissionLimits.fingerprint, key), gte(submissionLimits.createdAt, hourAgo)));

    if (value >= MAX_REQUESTS_PER_HOUR) {
      return Response.json({ error: "Забагато повідомлень. Спробуйте трохи пізніше." }, { status: 429 });
    }

    const id = crypto.randomUUID();
    await db.batch([
      db.insert(submissionLimits).values({ id: crypto.randomUUID(), fingerprint: key }),
      db.delete(submissionLimits).where(lt(submissionLimits.createdAt, twoDaysAgo)),
      db.insert(prayerRequests).values({ id, name, contact, message, confidential, consent }),
    ]);

    let notification: Awaited<ReturnType<typeof sendNotification>>;
    try {
      notification = await sendNotification({ id, name, contact, message, confidential });
    } catch (error) {
      notification = {
        status: "failed",
        error: error instanceof Error ? error.message.slice(0, 500) : "Unknown email error",
      };
    }

    await db
      .update(prayerRequests)
      .set({
        notificationStatus: notification.status,
        notificationError: notification.error,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(prayerRequests.id, id));

    return Response.json({ ok: true }, { status: 201 });
  } catch {
    return Response.json({ error: "Не вдалося зберегти прохання. Спробуйте пізніше." }, { status: 500 });
  }
}
