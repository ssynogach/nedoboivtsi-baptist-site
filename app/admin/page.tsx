import type { Metadata } from "next";
import Link from "next/link";
import { getPageAdminSession } from "@/lib/auth";
import AdminClient from "./admin-client";

/* eslint-disable @next/next/no-img-element */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Адмінпанель · ЄХБ Недобоївці",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const session = await getPageAdminSession();

  if (!session) {
    return (
      <main className="admin-gate">
        <div className="admin-gate-card">
          <img src="/assets/images/logo-refined.png" alt="" width="92" height="62" />
          <p className="admin-eyebrow">ЄХБ Недобоївці</p>
          <h1>Доступ до адмінпанелі не надано</h1>
          <p>Увійдіть за дозволеною електронною адресою або попросіть власника додати вашу адресу до списку адміністраторів.</p>
          <Link href="/">Повернутися на сайт</Link>
        </div>
      </main>
    );
  }

  return <AdminClient initialSession={session} />;
}
