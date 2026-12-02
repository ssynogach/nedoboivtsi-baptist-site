import materials from "@/content/pastor-materials.json";

export function pastorSection(id: number) {
  const section = materials.sections.find((item) => item.id === id);
  if (!section) throw new Error("Missing church material");
  return section.paragraphs;
}

export const beliefs = pastorSection(1).slice(0, 11).map((text) => {
  const dot = text.indexOf(". ");
  return { title: text.slice(0, dot), body: text.slice(dot + 2) };
});

export function churchScripture(section: string) {
  const passage = materials.scriptures.find((item) => item.section === section);
  if (!passage) throw new Error("Missing church scripture");
  const [reference, ...lines] = passage.text.split("\n");
  return { reference: reference.trim(), text: lines.join(" ").replace(/\s+/g, " ").trim() };
}

function escapeHtml(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}

export function scriptureHtml(section: string, className = "") {
  const verse = churchScripture(section);
  return `<blockquote class="church-scripture ${className}" lang="uk"><p>${escapeHtml(verse.text)}</p><cite>${escapeHtml(verse.reference)}</cite></blockquote>`;
}

export function homeMissionHtml() {
  return `<div class="container home-mission"><div><p class="eyebrow dark" data-i18n="missionEyebrow">Наша місія</p><h3 data-i18n="missionMotto">${escapeHtml(pastorSection(2)[2])}</h3></div><div><p data-i18n="missionText">${escapeHtml(pastorSection(2)[0])}</p><a class="text-link" href="/about#faith" data-i18n="aboutFaithLink">У що ми віримо</a></div></div>${`<div class="container">${scriptureHtml("Головна сторінка", "home-scripture")}</div>`}`;
}

export function homeNextStepHtml() {
  return `<section class="section next-step-preview" id="next-step"><div class="container next-step-preview-grid"><div><p class="eyebrow" data-i18n="nextEyebrow">Наступний крок</p><h2 data-i18n="nextTitle">Ваш крок до Бога</h2><p data-i18n="nextIntro">${escapeHtml(pastorSection(5)[0])}</p><a class="button button-primary" href="/next-step" data-i18n="nextReadMore">Дізнатися про наступний крок</a></div><div class="next-step-paths"><a href="/next-step#faith" data-i18n="nextFaith">Покаяння та віра</a><a href="/next-step#baptism" data-i18n="nextBaptism">Підготовка до хрещення</a><a href="/next-step#membership" data-i18n="nextMembership">Стати частиною церкви</a><a href="/next-step#family" data-i18n="nextFamily">Шлюб і сім’я</a><a href="/next-step#conversation" data-i18n="nextConversation">Поговорити з пастором</a></div></div></section>`;
}
