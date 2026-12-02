import type { Metadata } from "next";
import ChurchInfoLayout, { ChurchScripture, PastorContact } from "@/components/church-info-layout";
import { pastorSection } from "@/lib/pastor-content";

export const metadata: Metadata = { title: "Ваш крок до Бога | ЄХБ Недобоївці", description: "Духовна розмова, покаяння, підготовка до хрещення, членство в церкві та передшлюбна підготовка в громаді ЄХБ Недобоївці.", alternates: { canonical: "/next-step" } };

export default function NextStepPage() {
  const steps = pastorSection(5);
  const family = pastorSection(6);
  const conversation = pastorSection(7);
  return <ChurchInfoLayout title="Ваш крок до Бога" eyebrow="Двері церкви відкриті для вас" lead={steps[0]} image="/assets/images/church/worship.jpg" imageAlt="Богослужіння у Домі молитви церкви ЄХБ Недобоївці">
    <section className="section info-section"><div className="container"><nav className="step-topics" aria-label="Розділи сторінки"><a href="#faith">Покаяння</a><a href="#support">Духовна розмова</a><a href="#baptism">Хрещення</a><a href="#membership">Членство</a><a href="#family">Шлюб і сім’я</a><a href="#conversation">Поговорити з пастором</a></nav><div className="faith-step-grid">{[{id:"faith", index:1, verse:"Покаяння"},{id:"support",index:3,verse:"Духовна підтримка"},{id:"baptism",index:5,verse:"Водне хрещення"},{id:"membership",index:7,verse:"Членство в церкві"}].map((item) => <article className="faith-step" id={item.id} key={item.id}><h2>{steps[item.index]}</h2><p>{steps[item.index + 1]}</p><ChurchScripture section={item.verse} /><a className="text-link" href="#conversation">Звернутися до служителів</a></article>)}</div><p className="step-welcome">{steps[9]}</p></div></section>
    <section className="section info-family" id="family"><div className="container info-two-column"><div><p className="eyebrow dark">Шлюб і сім’я</p><h2>Підготовка до спільного життя</h2><ChurchScripture section="Шлюб і сім’я" /></div><div className="info-prose">{family.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}<a className="button button-dark" href="#conversation">Домовитися про зустріч</a></div></div></section>
    <section className="section info-section" id="bible-study"><div className="container info-two-column"><div><p className="eyebrow dark">Зростати разом</p><h2>Долучитися до вивчення Біблії</h2></div><div className="info-prose"><p>Молодь нашої церкви проводить розбори Слова Божого, до яких можна долучатися. Про наступну зустріч можна запитати служителів церкви.</p><a className="text-link" href="/#ministries">Дізнатися про служіння громади</a></div></div></section>
    <section className="section info-conversation" id="conversation"><div className="container info-two-column"><div><p className="eyebrow">Особиста духовна розмова</p><h2>Поговорити з пастором</h2><p>{conversation[0]}</p><ChurchScripture section="Духовна підтримка" /></div><div className="info-prose"><p>{conversation[1]}</p><PastorContact /><p>{conversation[4]}</p><p className="confidential-note">{conversation[3]}</p><a className="text-link" href="/#prayer">Залишити молитовне прохання</a></div></div></section>
  </ChurchInfoLayout>;
}
