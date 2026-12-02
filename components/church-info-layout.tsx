import type { ReactNode } from "react";
import { churchScripture } from "@/lib/pastor-content";

/* eslint-disable @next/next/no-img-element, @next/next/no-html-link-for-pages */
export function ChurchScripture({ section }: { section: string }) {
  const verse = churchScripture(section);
  return <blockquote className="church-scripture"><p>{verse.text}</p><cite>{verse.reference}</cite></blockquote>;
}

export function PastorContact({ compact = false }: { compact?: boolean }) {
  return <div className={`pastor-contact${compact ? " compact" : ""}`}>
    <a className="button button-primary" href="tel:+380665739733">Зателефонувати: +38 066 573 97 33</a>
    <a className="button button-outline" href="mailto:exb.nedoboivtci@gmail.com">Написати на пошту</a>
    {!compact && <p>Або зверніться до пастора особисто після богослужіння. <a href="/#schedule">Переглянути розклад</a></p>}
  </div>;
}

export default function ChurchInfoLayout({ title, lead, eyebrow, image, imageAlt, children }: {
  title: string; lead: string; eyebrow: string; image: string; imageAlt: string; children: ReactNode;
}) {
  return <>
    {/* eslint-disable-next-line @next/next/no-css-tags */}
    <link rel="stylesheet" href="/assets/styles.css" />
    {/* eslint-disable-next-line @next/next/no-css-tags */}
    <link rel="stylesheet" href="/assets/church-info.css" />
    <div className="public-site church-info-site">
      <a className="skip-link" href="#main">Перейти до змісту</a>
      <header className="site-header" id="top"><div className="header-inner container">
        <a className="brand" href="/" aria-label="ЄХБ Недобоївці — головна"><img src="/assets/images/logo-refined.png" width="56" height="56" alt="" /><span><strong>ЄХБ Недобоївці</strong><small data-i18n="brandSub">Дім молитви</small></span></a>
        <button className="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav"><span></span><span></span><span></span><span className="sr-only">Відкрити меню</span></button>
        <nav className="site-nav" id="site-nav" aria-label="Основна навігація">
          <a href="/" data-i18n="navHome">Головна</a><a href="/about" data-i18n="navChurch">Про церкву</a><a href="/next-step" data-i18n="navNextStep">Крок до Бога</a><a href="/#schedule" data-i18n="navSchedule">Розклад</a><a href="/#contact" data-i18n="navContact">Контакти</a>
        </nav>
        <button className="lang-toggle" type="button" aria-label="Switch language" data-lang-toggle>EN</button>
      </div></header>
      <main id="main" lang="uk">
        <section className="info-hero"><div className="container info-hero-grid"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="info-hero-lead">{lead}</p><a className="button button-ghost" href="#page-content">Читати далі</a></div><img src={image} alt={imageAlt} width="740" height="520" /></div></section>
        <p className="info-language-note container" lang="en" data-ukrainian-note hidden>The full church materials on this page are in Ukrainian. You are welcome to contact us by phone or email.</p>
        <div id="page-content">{children}</div>
      </main>
      <a className="history-home-return" href="/" data-home-return><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" /></svg><span data-i18n="homeReturn">На головну</span></a>
      <footer className="site-footer"><div className="container footer-grid"><a className="brand footer-brand" href="/"><img src="/assets/images/logo-refined.png" width="52" height="52" alt="" /><span><strong>ЄХБ Недобоївці</strong><small data-i18n="footerSub">Служимо Богові та людям</small></span></a><p>© <span id="year">{new Date().getUTCFullYear()}</span> Церква ЄХБ села Недобоївці</p><a href="/" data-i18n="homeReturn">На головну</a></div></footer>
    </div>
    <script src="/assets/script.js" defer />
  </>;
}
