"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GuideSection, GuideTask } from "@tazkeer/core/guide/guide";
import { TIP_AFTER_MS, TIP_FOR_MS, autoSection, isQuiet, sectionForPath, withSeen } from "@tazkeer/core/guide/state";
import { Icon } from "@/components/Icon";
import { getState as playerState } from "@/features/audio/player";
import { PRAYER_STORAGE_KEY, parsePrefs } from "@/features/prayer/storage";
import type { Dictionary } from "@/i18n/dictionaries";
import { OPEN_EVENT, guideState, setGuideState, useGuideState } from "./store";

type T = Dictionary["guide"];
type Open = { section: GuideSection; mode: "list" | "cards"; index: number; byHand: boolean };

const SESSION = "tazkeer-guide-session";
const session = {
  get: () => {
    try {
      return window.sessionStorage.getItem(SESSION);
    } catch {
      return "done";
    }
  },
  set: (v: string) => {
    try {
      window.sessionStorage.setItem(SESSION, v);
    } catch {}
  },
};

const hasPlace = () => {
  try {
    return !!parsePrefs(window.localStorage.getItem(PRAYER_STORAGE_KEY)).location;
  } catch {
    return false;
  }
};
const today = () => new Date().toLocaleDateString("en-CA");

/**
 * The cards of the page's section (opened once by themselves, then by the
 * "?" button) and the occasional feature tip. Both float over the page
 * without covering it or taking focus; the text is fetched only when needed.
 */
export function GuideHost({ locale, t }: { locale: "ar" | "en"; t: T }) {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const path = pathname.replace(/^\/(ar|en)(?=\/|$)/, "") || "/";
  const [open, setOpen] = useState<Open | null>(null);
  const [tip, setTip] = useState<GuideTask | null>(null);
  const guide = useRef<Promise<GuideSection[]> | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const state = useRef({ path, open, tip });
  useEffect(() => {
    state.current = { path, open, tip };
  }, [path, open, tip]);

  const load = useCallback(() => {
    guide.current ??= fetch(`/api/guide/${locale}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ guide: GuideSection[] }>) : Promise.reject(new Error("guide"))))
      .then((r) => r.guide);
    guide.current.catch(() => (guide.current = null));
    return guide.current;
  }, [locale]);

  const close = useCallback(() => {
    setOpen((o) => {
      if (o?.byHand) opener.current?.focus();
      return null;
    });
  }, []);

  // Another page: its own guide, not the last one's.
  const [shownFor, setShownFor] = useState(path);
  if (shownFor !== path) {
    setShownFor(path);
    setOpen(null);
    setTip(null);
  }

  // The first visit to a section opens its cards.
  useEffect(() => {
    if (session.get() === null) session.set(guideState().seen.length ? "open" : "first");
    const id = autoSection("web", path, guideState());
    if (!id) return;
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible" || playerState().active || state.current.open) return;
      if (document.querySelector(".reader-bar")) return;
      // The prayer and Qibla pages first ask for a city; wait for it.
      if ((id === "prayer" || id === "qibla") && !hasPlace()) return;
      clearInterval(timer);
      load()
        .then((g) => {
          const section = g.find((x) => x.id === id);
          if (!section || state.current.path !== path || state.current.open) return;
          setGuideState(withSeen(guideState(), id));
          setTip(null);
          setOpen({ section, mode: "cards", index: 0, byHand: false });
        })
        .catch(() => {});
    }, 1500);
    return () => clearInterval(timer);
  }, [path, load]);

  // The "?" button.
  useEffect(() => {
    const onOpen = () => {
      opener.current = document.querySelector<HTMLElement>(".guide-button");
      const id = sectionForPath("web", state.current.path);
      load()
        .then((g) => {
          const section = g.find((x) => x.id === id);
          if (!section) {
            router.push(`/${locale}/guide`);
            return;
          }
          setGuideState(withSeen(guideState(), section.id));
          setTip(null);
          setOpen((o) => (o ? null : { section, mode: "list", index: 0, byHand: true }));
        })
        .catch(() => router.push(`/${locale}/guide`));
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [load, locale, router]);

  // Following the steps in the Mushaf: the ayah's own panel takes this place.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.(".ayah, .ayah-num")) {
        setOpen(null);
        setTip(null);
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // One feature tip per visit, and never on the first.
  useEffect(() => {
    const since = Date.now();
    const timer = setInterval(() => {
      const now = state.current;
      if (session.get() !== "open") return clearInterval(timer);
      if (Date.now() - since < TIP_AFTER_MS || now.open || now.tip || isQuiet(now.path)) return;
      if (document.visibilityState !== "visible" || playerState().active || document.querySelector(".reader-bar")) return;
      const el = document.activeElement;
      if (el && ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)) return;
      session.set("done");
      clearInterval(timer);
      // The choosing needs the guide's own code, loaded with its text.
      Promise.all([load(), import("@tazkeer/core/guide/guide")])
        .then(([g, { nextTip, withTip }]) => {
          const next = nextTip(g, sectionForPath("web", state.current.path), guideState(), today());
          if (!next || state.current.open) return;
          setGuideState(withTip(g, guideState(), next.id, today()));
          setTip(next);
        })
        .catch(() => {});
    }, 2000);
    return () => clearInterval(timer);
  }, [load]);

  const showMe = (task: GuideTask) =>
    load()
      .then((g) => {
        const section = g.find((x) => x.id === task.section);
        if (section) setOpen({ section, mode: "cards", index: section.tasks.findIndex((x) => x.id === task.id), byHand: true });
        setTip(null);
      })
      .catch(() => {});

  if (open) return <Panel key={`${open.section.id}-${open.mode}-${open.index}`} open={open} path={path} locale={locale} t={t} onClose={close} onMode={(mode, index) => setOpen({ ...open, mode, index, byHand: true })} />;
  if (tip) return <Tip task={tip} t={t} onClose={() => setTip(null)} onShow={() => void showMe(tip)} />;
  return null;
}

/** "Try it now" only where it helps: never away from the Mushaf page being read. */
const leadsAway = (go: string, path: string) => go !== path && !(sectionForPath("web", go) === "reader" && sectionForPath("web", path) === "reader");

/** Swipes and arrow keys here must not turn the Mushaf's page behind. */
const keep = {
  onTouchStart: (e: React.TouchEvent) => e.stopPropagation(),
  onTouchEnd: (e: React.TouchEvent) => e.stopPropagation(),
};

function Panel({ open, path, locale, t, onClose, onMode }: { open: Open; path: string; locale: "ar" | "en"; t: T; onClose: () => void; onMode: (mode: Open["mode"], index: number) => void }) {
  const { section, mode } = open;
  const { auto } = useGuideState();
  const [index, setIndex] = useState(open.index);
  const [height, setHeight] = useState<number>();
  const track = useRef<HTMLOListElement>(null);
  const box = useRef<HTMLElement>(null);
  const num = new Intl.NumberFormat(locale);
  const last = section.tasks.length - 1;
  const sign = locale === "ar" ? -1 : 1;

  useEffect(() => {
    // Opened by hand: the keyboard and screen reader go with it. By itself: they stay where they are.
    if (open.byHand) box.current?.focus({ preventScroll: true });
    const el = track.current;
    if (el && open.index) el.scrollTo({ left: sign * open.index * el.clientWidth, behavior: "instant" });
  }, [open, sign]);

  // Only as tall as the card being read, so as little as possible of the page is hidden.
  useEffect(() => {
    const card = track.current?.children[index];
    if (!card) return;
    const ro = new ResizeObserver(() => setHeight((card as HTMLElement).offsetHeight));
    ro.observe(card);
    return () => ro.disconnect();
  }, [index, mode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: sign * i * el.clientWidth, behavior: calm ? "instant" : "smooth" });
  };

  return (
    <section
      ref={box}
      className="guide-panel"
      role="dialog"
      aria-label={`${t.button}: ${section.title}`}
      tabIndex={-1}
      {...keep}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.stopPropagation();
        if (mode !== "cards") return;
        e.preventDefault();
        const forward = (e.key === "ArrowLeft") === (locale === "ar");
        go(Math.max(0, Math.min(last, index + (forward ? 1 : -1))));
      }}
    >
      <header className="guide-head">
        <Icon name="help" size={20} />
        <p>{section.title}</p>
        {mode === "cards" && last > 0 && <span className="muted small">{t.count.replace("{n}", num.format(index + 1)).replace("{total}", num.format(last + 1))}</span>}
        <button type="button" className="icon-button" onClick={onClose} aria-label={t.close} title={t.close}>
          <Icon name="close" />
        </button>
      </header>

      {mode === "list" ? (
        <>
          <p className="guide-ask">{t.ask}</p>
          <ul className="guide-list">
            {section.tasks.map((x, i) => (
              <li key={x.id}>
                <button type="button" onClick={() => onMode("cards", i)}>
                  <span>{x.title}</span>
                  <Icon name="chevron-end" size={16} />
                </button>
              </li>
            ))}
          </ul>
          <label className="check guide-auto">
            <input type="checkbox" checked={auto} onChange={(e) => setGuideState({ ...guideState(), auto: e.target.checked })} />
            <span>{t.auto}</span>
          </label>
        </>
      ) : (
        <>
          <ol
            ref={track}
            className="guide-track"
            style={{ blockSize: height }}
            onScroll={(e) => {
              const el = e.currentTarget;
              setIndex(Math.max(0, Math.min(last, Math.round(Math.abs(el.scrollLeft) / Math.max(1, el.clientWidth)))));
            }}
          >
            {section.tasks.map((x, i) => (
              <li key={x.id} inert={i !== index}>
                <TaskBody task={x} />
                {x.go && leadsAway(x.go, path) && (
                  <Link className="guide-try" href={`/${locale}${x.go === "/" ? "" : x.go}`}>
                    {t.tryIt} <Icon name="arrow-end" size={16} />
                  </Link>
                )}
              </li>
            ))}
          </ol>
          <div className="guide-nav">
            <button type="button" className="button button-quiet" disabled={index === 0} onClick={() => go(index - 1)}>
              {t.prev}
            </button>
            <span className="guide-dots" aria-hidden="true">
              {section.tasks.map((x, i) => (
                <span key={x.id} data-on={i === index ? "true" : undefined} />
              ))}
            </span>
            {index < last ? (
              <button type="button" className="button button-primary" onClick={() => go(index + 1)}>
                {t.next}
              </button>
            ) : (
              <button type="button" className="button button-primary" onClick={onClose}>
                {t.done}
              </button>
            )}
          </div>
        </>
      )}
      <p className="guide-foot">
        <button type="button" className="link-button" onClick={() => onMode(mode === "list" ? "cards" : "list", 0)}>
          {mode === "list" ? t.browse : t.list}
        </button>
        <Link href={`/${locale}/guide#${section.id}`}>{t.full}</Link>
      </p>
    </section>
  );
}

export function TaskBody({ task }: { task: GuideTask }) {
  return (
    <>
      <h3>{task.title}</h3>
      {task.steps.length > 1 ? (
        <ol className="guide-steps">
          {task.steps.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
      ) : (
        <p>{task.steps[0]}</p>
      )}
      {task.note && <p className="muted small">{task.note}</p>}
    </>
  );
}

function Tip({ task, t, onClose, onShow }: { task: GuideTask; t: T; onClose: () => void; onShow: () => void }) {
  const [held, setHeld] = useState(false);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (held) return;
    const timer = setTimeout(() => closeRef.current(), TIP_FOR_MS);
    return () => clearTimeout(timer);
  }, [held]);
  return (
    <aside className="guide-tip" role="status" {...keep} onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <div>
        <p className="guide-tip-label">{t.tip}</p>
        <p>{task.tip}</p>
        <button type="button" className="link-button" onClick={onShow}>
          {t.showMe}
        </button>
      </div>
      <button type="button" className="icon-button" onClick={onClose} aria-label={t.closeTip} title={t.closeTip}>
        <Icon name="close" />
      </button>
    </aside>
  );
}
