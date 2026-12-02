"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { AdminSession } from "@/lib/auth";

type ContentItem = {
  id: string;
  kind: "event" | "news";
  title: string;
  summary: string;
  body: string;
  imageUrl: string | null;
  startsAt: string | null;
  endsAt: string | null;
  location: string;
  youtubeUrl: string | null;
  replacesSlot: "thursday" | "saturday" | "sunday_morning" | "sunday_evening" | null;
  status: "draft" | "published" | "hidden" | "archived";
  pinned: boolean;
  publishFrom: string | null;
  publishUntil: string | null;
  createdAt: string;
  updatedAt: string;
};

type Prayer = {
  id: string;
  name: string;
  contact: string;
  message: string;
  confidential: boolean;
  status: "new" | "read" | "praying" | "completed" | "archived";
  notificationStatus: "pending" | "sent" | "failed" | "disabled";
  createdAt: string;
};

type AdminUser = {
  id: string;
  email: string;
  name: string;
  role: "owner" | "pastor" | "editor" | "prayer";
  active: boolean;
  createdAt: string;
};

type AuditEntry = {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  details: string;
  createdAt: string;
};

type MediaItem = {
  url: string;
  label: string;
};

type DashboardData = {
  session: AdminSession;
  content: ContentItem[];
  prayers: Prayer[];
  users: AdminUser[];
  audit: AuditEntry[];
};

type Tab = "overview" | "content" | "prayers" | "access";

type ContentDraft = {
  id?: string;
  kind: "event" | "news";
  title: string;
  summary: string;
  body: string;
  imageUrl: string;
  startsAt: string;
  endsAt: string;
  location: string;
  youtubeUrl: string;
  replacesSlot: string;
  status: "draft" | "published" | "hidden" | "archived";
  pinned: boolean;
  publishFrom: string;
  publishUntil: string;
};

const emptyItem: ContentDraft = {
  kind: "event",
  title: "",
  summary: "",
  body: "",
  imageUrl: "",
  startsAt: "",
  endsAt: "",
  location: "Дім молитви, вул. Київська, 16-А",
  youtubeUrl: "",
  replacesSlot: "",
  status: "draft",
  pinned: false,
  publishFrom: "",
  publishUntil: "",
};

function localInput(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (number: number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function iso(value: string) {
  return value ? new Date(value).toISOString() : null;
}

function formatDate(value: string | null, withTime = true) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("uk-UA", {
    timeZone: "Europe/Kyiv",
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(value));
}

const statusLabels = {
  draft: "Чернетка",
  published: "Опубліковано",
  hidden: "Приховано",
  archived: "Архів",
};

const prayerLabels = {
  new: "Нове",
  read: "Прочитано",
  praying: "У молитві",
  completed: "Завершено",
  archived: "Архів",
};

export default function AdminClient({ initialSession }: { initialSession: AdminSession }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<ContentDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [userForm, setUserForm] = useState({ name: "", email: "", role: "pastor", active: true });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin", { cache: "no-store" });
      const payload = (await response.json()) as DashboardData & { error?: string };
      if (!response.ok) throw new Error(payload.error || "Не вдалося завантажити дані.");
      setData(payload);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не вдалося завантажити дані.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Завантажуємо приватні дані лише після відкриття захищеної сторінки.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const call = useCallback(async (body: Record<string, unknown>) => {
    setError("");
    setNotice("");
    const response = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json().catch(() => ({})) as { error?: string; [key: string]: unknown };
    if (!response.ok) throw new Error(payload.error || "Не вдалося виконати дію.");
    return payload;
  }, []);

  const stats = useMemo(() => ({
    published: data?.content.filter((item) => item.status === "published").length ?? 0,
    drafts: data?.content.filter((item) => item.status === "draft").length ?? 0,
    newPrayers: data?.prayers.filter((item) => item.status === "new").length ?? 0,
    admins: data?.users.filter((item) => item.active).length ?? 0,
  }), [data]);

  async function loadMediaLibrary() {
    setMediaLoading(true);
    try {
      const response = await fetch("/api/admin/upload", { cache: "no-store" });
      const payload = (await response.json()) as { error?: string; items?: MediaItem[] };
      if (!response.ok) throw new Error(payload.error || "Не вдалося завантажити фототеку.");
      setMediaItems(payload.items || []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не вдалося завантажити фототеку.");
    } finally {
      setMediaLoading(false);
    }
  }

  function editItem(item?: ContentItem) {
    void loadMediaLibrary();
    if (!item) {
      setEditing({ ...emptyItem });
      return;
    }
    setEditing({
      id: item.id,
      kind: item.kind,
      title: item.title,
      summary: item.summary,
      body: item.body,
      imageUrl: item.imageUrl || "",
      startsAt: localInput(item.startsAt),
      endsAt: localInput(item.endsAt),
      location: item.location,
      youtubeUrl: item.youtubeUrl || "",
      replacesSlot: item.replacesSlot || "",
      status: item.status,
      pinned: item.pinned,
      publishFrom: localInput(item.publishFrom),
      publishUntil: localInput(item.publishUntil),
    });
  }

  async function saveContent(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await call({
        action: "content.save",
        item: {
          ...editing,
          startsAt: iso(editing.startsAt),
          endsAt: iso(editing.endsAt),
          publishFrom: iso(editing.publishFrom),
          publishUntil: iso(editing.publishUntil),
          replacesSlot: editing.replacesSlot || null,
          imageUrl: editing.imageUrl || null,
          youtubeUrl: editing.youtubeUrl || null,
        },
      });
      setEditing(null);
      setNotice("Матеріал збережено.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не вдалося зберегти.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadImage(file: File) {
    if (!editing) return;
    setSaving(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/admin/upload", { method: "POST", body: form });
      const payload = (await response.json()) as { error?: string; item?: MediaItem };
      if (!response.ok) throw new Error(payload.error || "Не вдалося завантажити зображення.");
      if (!payload.item) throw new Error("Сховище не повернуло адресу зображення.");
      setEditing((current) => current ? { ...current, imageUrl: payload.item!.url } : current);
      setMediaItems((current) => [payload.item!, ...current.filter((item) => item.url !== payload.item!.url)]);
      setNotice("Зображення завантажено. Збережіть матеріал.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не вдалося завантажити зображення.");
    } finally {
      setSaving(false);
    }
  }

  async function quickAction(body: Record<string, unknown>, message: string) {
    try {
      await call(body);
      setNotice(message);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не вдалося виконати дію.");
    }
  }

  async function saveUser(event: React.FormEvent) {
    event.preventDefault();
    try {
      await call({ action: "admin.save", ...userForm });
      setUserForm({ name: "", email: "", role: "pastor", active: true });
      setNotice("Доступ збережено.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не вдалося зберегти доступ.");
    }
  }

  const session = data?.session || initialSession;

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" href="/">
          <img src="/assets/images/logo-refined.png" alt="" width="56" height="38" />
          <span><strong>ЄХБ Недобоївці</strong><small>Адмінпанель</small></span>
        </Link>
        <nav aria-label="Розділи адмінпанелі">
          <button className={tab === "overview" ? "active" : ""} onClick={() => setTab("overview")}>Огляд</button>
          {session.canManageContent ? <button className={tab === "content" ? "active" : ""} onClick={() => setTab("content")}>Події та новини</button> : null}
          {session.canViewPrayer ? <button className={tab === "prayers" ? "active" : ""} onClick={() => setTab("prayers")}>Молитовні прохання{stats.newPrayers ? <span>{stats.newPrayers}</span> : null}</button> : null}
          {session.canManageAdmins ? <button className={tab === "access" ? "active" : ""} onClick={() => setTab("access")}>Доступи</button> : null}
        </nav>
        <div className="admin-profile"><strong>{session.name}</strong><span>{session.email}</span><Link href="/">Перейти на сайт</Link></div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div><p className="admin-eyebrow">Керування сайтом</p><h1>{tab === "overview" ? "Огляд" : tab === "content" ? "Події та новини" : tab === "prayers" ? "Молитовні прохання" : "Доступи"}</h1></div>
          {tab === "content" ? <button className="admin-button primary" onClick={() => editItem()}>Додати матеріал</button> : null}
        </header>

        {notice ? <div className="admin-notice success" role="status">{notice}</div> : null}
        {error ? <div className="admin-notice error" role="alert">{error}</div> : null}
        {loading && !data ? <div className="admin-loading">Завантаження…</div> : null}

        {tab === "overview" && data ? (
          <div className="admin-stack">
            <div className="admin-stats">
              <article><span>Опубліковано</span><strong>{stats.published}</strong><small>актуальних матеріалів</small></article>
              <article><span>Чернетки</span><strong>{stats.drafts}</strong><small>чекають на публікацію</small></article>
              <article className={stats.newPrayers ? "attention" : ""}><span>Нові прохання</span><strong>{stats.newPrayers}</strong><small>ще не прочитано</small></article>
              {session.canManageAdmins ? <article><span>Мають доступ</span><strong>{stats.admins}</strong><small>активних адміністраторів</small></article> : null}
            </div>
            <section className="admin-panel">
              <div className="admin-panel-heading"><div><h2>Найближчі матеріали</h2><p>Опубліковані події автоматично зникнуть після завершення.</p></div></div>
              <ContentList items={data.content.slice(0, 6)} onEdit={editItem} onAction={quickAction} canDelete={session.canManageAdmins} />
            </section>
          </div>
        ) : null}

        {tab === "content" && data ? (
          <section className="admin-panel">
            <div className="admin-panel-heading"><div><h2>Усі матеріали</h2><p>Прихований матеріал залишається в базі, але не показується відвідувачам.</p></div></div>
            <ContentList items={data.content} onEdit={editItem} onAction={quickAction} canDelete={session.canManageAdmins} />
          </section>
        ) : null}

        {tab === "prayers" && data ? (
          <section className="admin-panel">
            <div className="admin-panel-heading"><div><h2>Отримані прохання</h2><p>Ці повідомлення конфіденційні. Видаляйте їх, коли зберігати більше не потрібно.</p></div></div>
            <div className="prayer-admin-list">
              {data.prayers.length ? data.prayers.map((prayer) => (
                <article className={`prayer-admin-card ${prayer.confidential ? "confidential" : ""}`} key={prayer.id}>
                  <div className="prayer-admin-head"><div><span>{prayer.confidential ? "Конфіденційно" : "Молитовне прохання"}</span><strong>{prayer.name || "Без імені"}</strong></div><time>{formatDate(prayer.createdAt)}</time></div>
                  <p>{prayer.message}</p>
                  {prayer.contact ? <small>Контакт: {prayer.contact}</small> : null}
                  <div className="admin-card-actions">
                    <select value={prayer.status} onChange={(event) => void quickAction({ action: "prayer.status", id: prayer.id, status: event.target.value }, "Статус прохання оновлено.")}>
                      {Object.entries(prayerLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                    <span className={`delivery ${prayer.notificationStatus}`}>{prayer.notificationStatus === "sent" ? "Лист надіслано" : prayer.notificationStatus === "disabled" ? "Пошта ще не підключена" : prayer.notificationStatus === "failed" ? "Помилка листа" : "Очікує листа"}</span>
                    <button className="danger-link" onClick={() => window.confirm("Видалити це прохання без можливості відновлення?") && void quickAction({ action: "prayer.delete", id: prayer.id }, "Прохання видалено.")}>Видалити</button>
                  </div>
                </article>
              )) : <p className="admin-empty">Молитовних прохань поки немає.</p>}
            </div>
          </section>
        ) : null}

        {tab === "access" && data && session.canManageAdmins ? (
          <div className="access-grid">
            <section className="admin-panel">
              <div className="admin-panel-heading"><div><h2>Додати доступ</h2><p>Людина входитиме за своєю електронною адресою через одноразовий код.</p></div></div>
              <form className="admin-form compact" onSubmit={saveUser}>
                <label><span>Ім’я</span><input value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} /></label>
                <label><span>Електронна адреса</span><input type="email" required value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} /></label>
                <label><span>Роль</span><select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}><option value="pastor">Пастор</option><option value="editor">Редактор</option><option value="prayer">Лише молитва</option><option value="owner">Власник</option></select></label>
                <button className="admin-button primary" type="submit">Зберегти доступ</button>
              </form>
            </section>
            <section className="admin-panel">
              <div className="admin-panel-heading"><div><h2>Адміністратори</h2><p>Молитовні прохання доступні власникам, пасторам і відповідальним за молитву. Редактори працюють лише з подіями та новинами.</p></div></div>
              <div className="user-list">
                {data.users.map((user) => <article key={user.id}><div><strong>{user.name || user.email}</strong><span>{user.email}</span></div><div><span className="role-badge">{user.role}</span>{user.email !== session.email ? <button className="danger-link" onClick={() => window.confirm("Забрати доступ у цієї людини?") && void quickAction({ action: "admin.delete", id: user.id }, "Доступ видалено.")}>Забрати доступ</button> : <small>Це ви</small>}</div></article>)}
              </div>
            </section>
            <section className="admin-panel audit-panel">
              <div className="admin-panel-heading"><div><h2>Останні дії</h2><p>Журнал змін допомагає бачити, хто редагував сайт.</p></div></div>
              <div className="audit-list">{data.audit.map((entry) => <div key={entry.id}><time>{formatDate(entry.createdAt)}</time><strong>{entry.actorEmail}</strong><span>{entry.action} · {entry.entityType} {entry.details ? `· ${entry.details}` : ""}</span></div>)}</div>
            </section>
          </div>
        ) : null}
      </section>

      {editing ? (
        <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="content-form-title">
          <form className="admin-form modal-card" onSubmit={saveContent}>
            <div className="modal-heading"><div><p className="admin-eyebrow">Матеріал сайту</p><h2 id="content-form-title">{editing.id ? "Редагувати" : "Додати подію або новину"}</h2></div><button type="button" className="modal-close" onClick={() => setEditing(null)} aria-label="Закрити">×</button></div>
            <div className="form-two">
              <label><span>Тип</span><select value={editing.kind} onChange={(e) => setEditing({ ...editing, kind: e.target.value as "event" | "news" })}><option value="event">Подія з датою</option><option value="news">Новина або оголошення</option></select></label>
              <label><span>Стан</span><select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as typeof editing.status })}>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            </div>
            <label><span>Назва</span><input required maxLength={160} value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></label>
            <label><span>Короткий анонс</span><textarea rows={3} maxLength={500} value={editing.summary} onChange={(e) => setEditing({ ...editing, summary: e.target.value })} /></label>
            <label><span>Докладний опис</span><textarea rows={5} maxLength={10000} value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} /></label>
            {editing.kind === "event" ? <>
              <div className="form-two"><label><span>Початок</span><input type="datetime-local" required value={editing.startsAt} onChange={(e) => setEditing({ ...editing, startsAt: e.target.value })} /></label><label><span>Завершення</span><input type="datetime-local" value={editing.endsAt} onChange={(e) => setEditing({ ...editing, endsAt: e.target.value })} /></label></div>
              <label><span>Місце</span><input value={editing.location} onChange={(e) => setEditing({ ...editing, location: e.target.value })} /></label>
              <label><span>Яке звичайне служіння замінює</span><select value={editing.replacesSlot} onChange={(e) => setEditing({ ...editing, replacesSlot: e.target.value })}><option value="">Не замінює</option><option value="thursday">Четвергове</option><option value="saturday">Суботнє</option><option value="sunday_morning">Недільне ранкове</option><option value="sunday_evening">Недільне вечірнє</option></select></label>
            </> : null}
            <div className="form-two"><label><span>Показувати від</span><input type="datetime-local" value={editing.publishFrom} onChange={(e) => setEditing({ ...editing, publishFrom: e.target.value })} /></label><label><span>Приховати після</span><input type="datetime-local" value={editing.publishUntil} onChange={(e) => setEditing({ ...editing, publishUntil: e.target.value })} /></label></div>
            <label><span>Посилання на YouTube</span><input type="url" value={editing.youtubeUrl} onChange={(e) => setEditing({ ...editing, youtubeUrl: e.target.value })} /><small>Посилання можна додати або змінити й після початку події.</small></label>
            <fieldset className="media-library">
              <legend>Зображення для заставки</legend>
              <p>Оберіть фотографію з фототеки або завантажте нову з комп’ютера.</p>
              {mediaLoading ? <div className="media-loading">Завантажуємо фототеку…</div> : (
                <div className="media-grid">
                  {mediaItems.map((item) => (
                    <button type="button" key={item.url} className={editing.imageUrl === item.url ? "selected" : ""} onClick={() => setEditing({ ...editing, imageUrl: item.url })} aria-pressed={editing.imageUrl === item.url}>
                      <img src={item.url} alt="" loading="lazy" />
                      <span>{item.label}</span>
                      {editing.imageUrl === item.url ? <strong>Обрано</strong> : null}
                    </button>
                  ))}
                </div>
              )}
              <div className="media-actions">
                <input className="visually-hidden" id="event-cover-upload" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => event.target.files?.[0] && void uploadImage(event.target.files[0])} />
                <label className="admin-upload-button" htmlFor="event-cover-upload">Завантажити з комп’ютера</label>
                {editing.imageUrl ? <button type="button" className="remove-image" onClick={() => setEditing({ ...editing, imageUrl: "" })}>Прибрати заставку</button> : null}
              </div>
              {editing.imageUrl ? <div className="selected-image-preview"><img src={editing.imageUrl} alt="Обрана заставка" /><span>Це зображення буде показано на картці події.</span></div> : null}
            </fieldset>
            <label className="admin-check"><input type="checkbox" checked={editing.pinned} onChange={(e) => setEditing({ ...editing, pinned: e.target.checked })} /><span>Закріпити як найважливіше</span></label>
            <div className="modal-actions"><button type="button" className="admin-button secondary" onClick={() => setEditing(null)}>Скасувати</button><button className="admin-button primary" disabled={saving} type="submit">{saving ? "Зберігаємо…" : "Зберегти"}</button></div>
          </form>
        </div>
      ) : null}
    </main>
  );
}

function ContentList({ items, onEdit, onAction, canDelete }: {
  items: ContentItem[];
  onEdit: (item: ContentItem) => void;
  onAction: (body: Record<string, unknown>, message: string) => Promise<void>;
  canDelete: boolean;
}) {
  if (!items.length) return <p className="admin-empty">Матеріалів поки немає.</p>;
  return <div className="content-admin-list">{items.map((item) => (
    <article key={item.id}>
      {item.imageUrl ? <img src={item.imageUrl} alt="" /> : <div className="content-placeholder">{item.kind === "event" ? "Подія" : "Новина"}</div>}
      <div className="content-admin-body"><div className="content-admin-meta"><span className={`status ${item.status}`}>{statusLabels[item.status]}</span><span>{item.kind === "event" ? formatDate(item.startsAt) : "Оголошення"}</span></div><h3>{item.title}</h3><p>{item.summary || "Без короткого опису"}</p><div className="admin-card-actions"><button onClick={() => onEdit(item)}>Редагувати</button>{item.status !== "published" ? <button onClick={() => void onAction({ action: "content.status", id: item.id, status: "published" }, "Матеріал опубліковано.")}>Опублікувати</button> : <button onClick={() => void onAction({ action: "content.status", id: item.id, status: "hidden" }, "Матеріал приховано із сайту.")}>Приховати</button>}<button onClick={() => void onAction({ action: "content.status", id: item.id, status: "archived" }, "Матеріал переміщено в архів.")}>В архів</button>{canDelete ? <button className="danger-link" onClick={() => window.confirm("Видалити матеріал без можливості відновлення?") && void onAction({ action: "content.delete", id: item.id }, "Матеріал видалено.")}>Видалити</button> : null}</div></div>
    </article>
  ))}</div>;
}
