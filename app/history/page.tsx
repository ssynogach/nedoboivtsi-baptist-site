import type { Metadata } from "next";
import legacyDocument from "@/content/legacy-index.html?raw";
import { scriptureHtml } from "@/lib/pastor-content";

/* eslint-disable @next/next/no-img-element, @next/next/no-html-link-for-pages */

export const metadata: Metadata = {
  title: "Історія церкви | ЄХБ Недобоївці",
  description: "Історія церкви ЄХБ села Недобоївці: хронологія, ювілейна книга, архівні фотографії та документальні відео.",
  alternates: { canonical: "/history" },
};

function extractHistory(document: string) {
  const start = document.indexOf('<section class="history history-preview" id="history">');
  const end = document.indexOf('<section class="section pastors"', start);
  if (start < 0 || end < 0) return "";

  return document
    .slice(start, end)
    .replace('class="history history-preview"', 'class="history history-page"')
    .replace(
      'href="/history" data-i18n="historyBookLink">Вся історія церкви',
      'href="#history-chronicle">Перейти до хронології',
    )
    .replace('href="/history#history-videos"', 'href="#history-videos"')
    .replace('<div class="history-chronicle"', `<div class="container history-scripture">${scriptureHtml("Історія церкви")}</div><div class="history-chronicle"`);
}

export default function HistoryPage() {
  const history = extractHistory(legacyDocument);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <link rel="stylesheet" href="/assets/styles.css" />
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <link rel="stylesheet" href="/assets/church-info.css" />
      <div className="public-site history-site">
        <a className="skip-link" href="#history">Перейти до історії</a>
        <header className="site-header" id="top">
          <div className="header-inner container">
            <a className="brand" href="/" aria-label="Церква ЄХБ Недобоївці — головна">
              <img src="/assets/images/logo-refined.png" width="56" height="56" alt="" />
              <span><strong>ЄХБ Недобоївці</strong><small>Історія церкви</small></span>
            </a>
            <button className="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">
              <span></span><span></span><span></span><span className="sr-only">Відкрити меню</span>
            </button>
            <nav className="site-nav" id="site-nav" aria-label="Навігація сторінки історії">
              <a href="/">Головна</a>
              <a href="#history-chronicle">Хронологія</a>
              <a href="#history-book">Книга</a>
              <a href="#history-videos">Відео</a>
              <a href="/#contact">Контакти</a>
            </nav>
            <button className="lang-toggle" type="button" aria-label="Switch language" data-lang-toggle>EN</button>
          </div>
        </header>
        <a className="history-home-return" href="/" data-home-return>
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" />
          </svg>
          <span data-i18n="homeReturn">На головну</span>
        </a>
        <main dangerouslySetInnerHTML={{ __html: history }} />
        <footer className="site-footer">
          <div className="container footer-grid">
            <div className="brand footer-brand"><img src="/assets/images/logo-refined.png" width="52" height="52" alt="" /><span><strong>ЄХБ Недобоївці</strong><small>Бережемо пам’ять поколінь</small></span></div>
            <p>© <span id="year">{new Date().getUTCFullYear()}</span> Церква ЄХБ села Недобоївці</p>
            <a href="/">Повернутися на головну</a>
          </div>
        </footer>
      </div>
      <script src="/assets/script.js" defer />
    </>
  );
}
