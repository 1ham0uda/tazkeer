import { Icon } from "@/components/Icon";
import { UpcomingEvents } from "@/features/hijri/UpcomingEvents";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { images } from "@/lib/images";

const featureOrder = ["prayer", "qibla", "quran", "adhkar", "hadith", "names", "hijri"] as const satisfies readonly (keyof Dictionary["features"])[];

// Sections with a working browser preview, and their route.
const liveFeatures: Partial<Record<(typeof featureOrder)[number], string>> = {
  prayer: "prayer-times",
  qibla: "qibla",
  hijri: "hijri",
  quran: "quran",
  adhkar: "adhkar",
  hadith: "hadith",
  names: "names",
};

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);

  return (
    <>
      <section className="hero">
        {/* Decorative photo; credited on the credits page. */}
        <Image className="hero-image" src={images.hero} alt="" priority sizes="100vw" placeholder="blur" />
        <div className="hero-overlay" aria-hidden="true" />
        <div className="container hero-inner">
          <p className="eyebrow">{t.home.eyebrow}</p>
          <h1>{t.home.heading}</h1>
          <p className="lead">{t.home.lead}</p>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <UpcomingEvents h={t.hijri} locale={locale} limit={4} link />
        </div>
      </section>

      <section id="features" className="section" aria-labelledby="features-heading">
        <div className="container">
          <h2 id="features-heading">{t.home.featuresHeading}</h2>
          <p className="muted">{t.home.featuresNote}</p>
          <ul className="card-grid">
            {featureOrder.map((key) => (
              <li key={key} className="card">
                <Image
                  className="card-image"
                  src={images[key]}
                  alt=""
                  sizes="(min-width: 72rem) 17rem, (min-width: 40rem) 45vw, 92vw"
                  placeholder="blur"
                />
                <div className="card-head">
                  <h3>{t.features[key].title}</h3>
                  {key in liveFeatures ? (
                    <span className="badge badge-live">{t.home.status.preview}</span>
                  ) : (
                    <span className="badge">{t.home.status.planned}</span>
                  )}
                </div>
                <p>{t.features[key].body}</p>
                {key in liveFeatures && (
                  <Link className="card-link" href={`/${locale}/${liveFeatures[key]}`}>
                    {t.home.open} <Icon name="arrow-end" size={16} />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section-subtle" aria-labelledby="principles-heading">
        <div className="container">
          <h2 id="principles-heading">{t.home.principlesHeading}</h2>
          <ul className="principles">
            <li>{t.home.principles.privacy}</li>
            <li>{t.home.principles.sources}</li>
            <li>{t.home.principles.offline}</li>
          </ul>
        </div>
      </section>
    </>
  );
}
