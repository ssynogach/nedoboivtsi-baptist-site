import { and, asc, desc, eq, gte, isNull, lte, or } from "drizzle-orm";
import { getDb } from "@/db";
import { contentItems } from "@/db/schema";

export type PublicContentItem = typeof contentItems.$inferSelect;

export async function archiveExpiredEvents() {
  const now = new Date().toISOString();
  const db = getDb();
  await db
    .update(contentItems)
    .set({ status: "archived", updatedAt: now })
    .where(and(eq(contentItems.kind, "event"), eq(contentItems.status, "published"), lte(contentItems.endsAt, now)));
}

export async function getPublicContent() {
  const now = new Date().toISOString();
  const db = getDb();
  return db
    .select()
    .from(contentItems)
    .where(
      and(
        eq(contentItems.status, "published"),
        or(eq(contentItems.kind, "news"), isNull(contentItems.endsAt), gte(contentItems.endsAt, now)),
        or(isNull(contentItems.publishFrom), lte(contentItems.publishFrom, now)),
        or(isNull(contentItems.publishUntil), gte(contentItems.publishUntil, now)),
      ),
    )
    .orderBy(desc(contentItems.pinned), asc(contentItems.startsAt), desc(contentItems.createdAt))
    .limit(12);
}

function escapeHtml(value: string | null | undefined) {
  return (value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function safeUrl(value: string | null | undefined) {
  if (!value) return "";
  if (value.startsWith("/media/") || value.startsWith("/assets/")) return escapeHtml(value);
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? escapeHtml(url.toString()) : "";
  } catch {
    return "";
  }
}

function formatEventDate(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("uk-UA", {
    timeZone: "Europe/Kyiv",
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

const slotLabels: Record<string, string> = {
  thursday: "четвергове служіння",
  saturday: "суботнє служіння",
  sunday_morning: "недільне ранкове служіння",
  sunday_evening: "недільне вечірнє служіння",
};

export function renderPublicUpdates(items: PublicContentItem[]) {
  const cards = items.length
    ? items
        .map((item) => {
          const image = safeUrl(item.imageUrl);
          const youtube = safeUrl(item.youtubeUrl);
          const date = item.kind === "event" ? formatEventDate(item.startsAt) : "";
          const replacement = item.replacesSlot ? slotLabels[item.replacesSlot] : "";
          return `
            <article class="update-card${item.pinned ? " featured" : ""}">
              ${image ? `<img src="${image}" alt="" loading="lazy">` : ""}
              <div class="update-card-body">
                <div class="update-meta"><span>${item.kind === "event" ? "Подія" : "Оголошення"}</span>${date ? `<time>${escapeHtml(date)}</time>` : ""}</div>
                <h3>${escapeHtml(item.title)}</h3>
                ${item.summary ? `<p>${escapeHtml(item.summary)}</p>` : ""}
                ${item.location && item.kind === "event" ? `<small>Місце: ${escapeHtml(item.location)}</small>` : ""}
                ${replacement ? `<small class="replacement-note">Цього дня замінює ${escapeHtml(replacement)}.</small>` : ""}
                ${youtube ? `<a class="text-link" href="${youtube}" target="_blank" rel="noopener noreferrer">Відкрити трансляцію або відео</a>` : ""}
              </div>
            </article>`;
        })
        .join("")
    : `<div class="updates-empty"><p>Нові святкові події та важливі оголошення з’являться тут.</p></div>`;

  return `
    <section class="section updates" id="updates" lang="uk">
      <div class="container">
        <div class="section-heading">
          <div><p class="eyebrow dark">Актуально</p><h2>Найближчі події та оголошення</h2></div>
          <p>Святкові богослужіння, зустрічі й важливі новини громади.</p>
        </div>
        <div class="updates-grid">${cards}</div>
      </div>
    </section>`;
}
