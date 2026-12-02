import type { Metadata } from "next";
import ChurchInfoLayout, { ChurchScripture } from "@/components/church-info-layout";
import { beliefs, pastorSection } from "@/lib/pastor-content";

export const metadata: Metadata = { title: "Про церкву та нашу віру | ЄХБ Недобоївці", description: "Місія, віровчення, належність до братства та офіційна інформація церкви ЄХБ села Недобоївці.", alternates: { canonical: "/about" } };

export default function AboutPage() {
  const identity = pastorSection(3);
  return <ChurchInfoLayout title="Про нашу церкву" eyebrow="Віра · місія · громада" lead={identity[0]} image="/assets/images/church/community.jpg" imageAlt="Громада церкви ЄХБ Недобоївці">
    <section className="section info-section"><div className="container info-two-column"><div><p className="eyebrow dark">Хто ми</p><h2>Частина великої християнської родини</h2></div><div className="info-prose"><p>{identity[1]}</p><p>{identity[2]}</p><a className="text-link" href="https://www.baptyst.com/" target="_blank" rel="noopener noreferrer">Офіційний сайт ВСЦ ЄХБ</a><a className="text-link info-related-link" href="/history">Історія церкви: 1925–2025</a></div></div></section>
    <section className="section info-mission" id="mission"><div className="container info-two-column"><div><p className="eyebrow">Наша місія</p><h2 className="mission-motto">{pastorSection(2)[2]}</h2></div><div className="info-prose"><p>{pastorSection(2)[0]}</p><ChurchScripture section="Наша місія" /></div></div></section>
    <section className="section info-section" id="faith"><div className="container"><div className="section-heading"><div><p className="eyebrow dark">Основи віри</p><h2>У що ми віримо</h2></div><p>Основою нашої віри, життя та служіння є Святе Письмо.</p></div><ChurchScripture section="Основи віри" /><div className="belief-list">{beliefs.map((belief) => <details key={belief.title}><summary><h3>{belief.title}</h3></summary><p>{belief.body}</p></details>)}</div><a className="button button-dark" href="https://www.baptyst.com/statement-of-faith/" target="_blank" rel="noopener noreferrer">Повне віровчення нашого братства</a></div></section>
    <section className="section info-legal" id="legal"><div className="container"><p className="eyebrow dark">Офіційні відомості</p><h2>Юридична інформація</h2><dl className="legal-list">{pastorSection(4).map((line) => { const colon = line.indexOf(": "); return <div key={line}><dt>{line.slice(0, colon)}</dt><dd lang={line.startsWith("Назва англійською") ? "en" : "uk"}>{line.slice(colon + 2)}</dd></div>; })}</dl></div></section>
    <section className="section info-close"><div className="container"><p className="eyebrow">Відкрита розмова</p><h2>Хочете дізнатися більше?</h2><p>Запитуйте, знайомтеся з громадою та робіть свій наступний крок у вірі.</p><a className="button button-primary" href="/next-step">Ваш крок до Бога</a></div></section>
  </ChurchInfoLayout>;
}
