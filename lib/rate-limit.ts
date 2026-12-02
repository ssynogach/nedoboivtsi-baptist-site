import { env } from "cloudflare:workers";
import { RESERVE_RATE_SQL } from "./rate-limit-sql.mjs";

let lastCleanup = 0;
export async function cleanupRateLimits() {
  if (!env.DB || Date.now() - lastCleanup < 60 * 60 * 1000) return;
  await env.DB.prepare("DELETE FROM submission_limits WHERE datetime(created_at) < datetime('now', '-2 days')").run();
  lastCleanup = Date.now();
}

export async function reserveRateLimit(scope: string, identity: string, max: number, seconds: number) {
  if (!env.DB) throw new Error("Rate-limit database unavailable");
  const salt = env.PRAYER_RATE_SALT || "nedoboivtsi-prayer-rate-v1";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${scope}:${identity}`));
  const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const now = new Date();
  const row = await env.DB.prepare(RESERVE_RATE_SQL).bind(
    crypto.randomUUID(), fingerprint, now.toISOString(), fingerprint,
    new Date(now.getTime() - seconds * 1000).toISOString(), max,
  ).first<{ id: string }>();
  return row !== null;
}

export function rateLimitResponse(seconds: number) {
  return Response.json({ error: "Забагато запитів. Спробуйте трохи пізніше." }, {
    status: 429,
    headers: { "Retry-After": String(seconds), "Cache-Control": "private, no-store" },
  });
}
