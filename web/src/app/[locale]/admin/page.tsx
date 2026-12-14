import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminControls } from "@/features/admin/AdminControls";
import { AdminInbox } from "@/features/contact/AdminInbox";
import { AdminLive } from "@/features/telemetry/AdminLive";
import { AdminReports } from "@/features/telemetry/AdminReports";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { isAdmin } from "@/server/contact";
import { currentUser } from "@/server/session";

export const dynamic = "force-dynamic";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).admin.title, robots: { index: false, follow: false } } : {};
}

/** Administrators only (TAZKEER_ADMIN_EMAILS). Everyone else gets the ordinary 404 page. */
export default async function AdminPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  if (!isAdmin(await currentUser().catch(() => null))) notFound();
  const d = getDictionary(locale);
  return (
    <section className="section">
      <div className="container narrow">
        <h1>{d.admin.title}</h1>
        <p className="lead">{d.admin.lead}</p>
        <h2>{d.admin.live.title}</h2>
        <AdminLive locale={locale} t={d.admin.live} />
        <h2>{d.admin.reports.title}</h2>
        <AdminReports locale={locale} t={d.admin.reports} statuses={d.admin.statuses} kinds={d.contact.kinds} />
        <h2>{d.admin.controls.title}</h2>
        <p className="lead">{d.admin.controls.lead}</p>
        <AdminControls locale={locale} t={d.admin.controls} />
        <h2>{d.admin.inboxTitle}</h2>
        <AdminInbox locale={locale} t={d.admin} kinds={d.contact.kinds} />
      </div>
    </section>
  );
}
