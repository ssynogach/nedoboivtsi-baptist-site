import legacyDocument from "@/content/legacy-index.html?raw";
import { getPublicContent, renderPublicUpdates } from "@/lib/content";
import { env } from "cloudflare:workers";
import { homeMissionHtml, homeNextStepHtml, scriptureHtml } from "@/lib/pastor-content";

export const dynamic = "force-dynamic";

function extractBody(document: string) {
  const match = document.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  return (match?.[1] ?? document).replace(/<script\s+src=["']assets\/script\.js["']\s+defer><\/script>/i, "");
}

function composeHome(document: string, updates: string) {
  const schedulePattern = /\s*<section class="section schedule-section" id="schedule">[\s\S]*?<\/section>/;
  const schedule = document.match(schedulePattern)?.[0]?.trim() ?? "";
  const withoutOriginalPlacement = document
    .replace(schedulePattern, "")
    .replace("<!-- PUBLIC_UPDATES -->", "");

  return withoutOriginalPlacement.replace(
    '<section class="history history-preview" id="history">',
    `${schedule}\n\n    ${updates}\n\n    <section class="history history-preview" id="history">`,
  );
}

export default async function Home() {
  const items = await getPublicContent();
  const turnstileKey = env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
  const updates = renderPublicUpdates(items);
  const content = composeHome(extractBody(legacyDocument), updates)
    .replace("<!-- HOME_MISSION -->", homeMissionHtml())
    .replace("<!-- NEXT_STEP_PREVIEW -->", homeNextStepHtml())
    .replace("<!-- MINISTRY_SCRIPTURE -->", scriptureHtml("Церковні служіння"))
    .replace("<!-- MERCY_SCRIPTURE -->", scriptureHtml("Милосердя та волонтерство", "ministry-scripture"))
    .replace("<!-- PRAYER_SCRIPTURE -->", scriptureHtml("Молитва"))
    .replace(
      "<!-- TURNSTILE -->",
      turnstileKey
        ? `<div class="cf-turnstile" data-action="prayer" data-sitekey="${turnstileKey.replaceAll('"', "&quot;")}"></div>`
        : "",
    );

  return (
    <>
      {/* The legacy public design is intentionally isolated in its own stylesheet. */}
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <link rel="stylesheet" href="/assets/styles.css" />
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <link rel="stylesheet" href="/assets/church-info.css" />
      <div className="public-site" dangerouslySetInnerHTML={{ __html: content }} />
      {turnstileKey ? <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer /> : null}
      <script src="/assets/script.js" defer />
    </>
  );
}
