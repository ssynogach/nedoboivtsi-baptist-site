import type { Metadata } from "next";
import Link from "next/link";
import legacyDocument from "@/content/legacy-index.html?raw";

/* eslint-disable @next/next/no-img-element */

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
    .replace('href="/history#history-videos"', 'href="#history-videos"');
}

export default function HistoryPage() {
  const history = extractHistory(legacyDocument);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <link rel="stylesheet" href="/assets/styles.css" />
      <div className="public-site history-site">
        <a className="skip-link" href="#history">Перейти до історії</a>
        <header className="site-header" id="top">
          <div className="header-inner container">
            <Link className="brand" href="/" aria-label="Церква ЄХБ Недобоївці — головна">
              <img src="/assets/images/logo-refined.png" width="56" height="56" alt="" />
              <span><strong>ЄХБ Недобоївці</strong><small>Історія церкви</small></span>
            </Link>
            <button className="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">
              <span></span><span></span><span></span><span className="sr-only">Відкрити меню</span>
            </button>
            <nav className="site-nav" id="site-nav" aria-label="Навігація сторінки історії">
              <Link href="/">Головна</Link>
              <a href="#history-chronicle">Хронологія</a>
              <a href="#history-book">Книга</a>
              <a href="#history-videos">Відео</a>
              <Link href="/#contact">Контакти</Link>
            </nav>
            <button className="lang-toggle" type="button" aria-label="Switch language" data-lang-toggle>EN</button>
          </div>
        </header>
        <main dangerouslySetInnerHTML={{ __html: history }} />
        <footer className="site-footer">
          <div className="container footer-grid">
            <div className="brand footer-brand"><img src="/assets/images/logo-refined.png" width="52" height="52" alt="" /><span><strong>ЄХБ Недобоївці</strong><small>Бережемо пам’ять поколінь</small></span></div>
            <p>© <span id="year"></span> Церква ЄХБ села Недобоївці</p>
            <Link href="/">Повернутися на головну</Link>
          </div>
        </footer>
      </div>
      <script src="/assets/script.js" defer />
    </>
  );
}
