import type { Dictionary } from "@/i18n/dictionaries";
import { STORE_LINKS, type Store } from "@/lib/stores";

type D = Dictionary["home"]["download"];

const NAMES: Record<Store, string> = { appStore: "App Store", googlePlay: "Google Play" };

// Generic glyphs, not the stores' own marks.
function Glyph({ store }: { store: Store }) {
  return store === "appStore" ? (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="6" y="2.5" width="12" height="19" rx="2.6" />
      <path d="M10.5 18.5h3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 3.8v16.4a.8.8 0 0 0 1.2.7l13.6-8.2a.8.8 0 0 0 0-1.4L7.7 3.1a.8.8 0 0 0-1.2.7Z" />
    </svg>
  );
}

/** The two download buttons. Placeholder links (empty in STORE_LINKS) point to the download section. */
export function StoreButtons({ d, locale, compact = false }: { d: D; locale: string; compact?: boolean }) {
  return (
    <div className={compact ? "store-buttons is-compact" : "store-buttons"}>
      {(Object.keys(STORE_LINKS) as Store[]).map((store) => {
        const href = STORE_LINKS[store];
        const soon = !href;
        return (
          <a
            key={store}
            className="store-button"
            href={soon ? `/${locale}#get-app` : href}
            {...(soon ? {} : { target: "_blank", rel: "noopener" })}
            aria-label={soon ? `${d.from} ${NAMES[store]} (${d.soon})` : `${d.from} ${NAMES[store]}`}
          >
            <Glyph store={store} />
            <span className="store-text">
              <small>{d.from}</small>
              <strong dir="ltr">{NAMES[store]}</strong>
            </span>
            {soon && <span className="store-soon">{d.soon}</span>}
          </a>
        );
      })}
    </div>
  );
}
