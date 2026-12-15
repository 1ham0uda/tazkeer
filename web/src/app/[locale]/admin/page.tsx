import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminDashboard } from "@/features/admin/AdminDashboard";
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
      <div className="container admin">
        <h1>{d.admin.title}</h1>
        <p className="lead">{d.admin.lead}</p>
        <AdminDashboard locale={locale} t={d.admin} kinds={d.contact.kinds} />
      </div>
    </section>
  );
}
