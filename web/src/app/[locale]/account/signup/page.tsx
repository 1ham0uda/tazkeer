import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuthForm } from "@/features/account/AuthForm";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).account.signupTitle } : {};
}

export default async function SignupPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).account;
  return (
    <section className="section">
      <div className="container narrow">
        <h1>{t.signupTitle}</h1>
        <p className="lead">{t.signupLead}</p>
        <AuthForm mode="signup" locale={locale} t={t} />
      </div>
    </section>
  );
}
