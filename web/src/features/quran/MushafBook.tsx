"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";

export type BookPage = { p: number; body: ReactNode; footer: ReactNode };

type Labels = { next: string; prev: string; pageOf: string; nav: string };

// Two pages side by side from this viewport width, when the screen is not tall and narrow.
const SPREAD_QUERY = "(min-width: 62rem) and (min-aspect-ratio: 9/10)";
// Text sizes a page may take (rem): the largest that fits.
const MIN_REM = 0.85;
const MAX_REM = 2.6;

// The page turn: the browser keeps a picture of the old page while the new one
// loads, and the CSS in globals.css turns it (View Transitions). Browsers
// without it just change the page.
let turned: (() => void) | null = null;
// Remembered after the first page, so the next page opens in the same layout
// (the first render must match the server's, which shows one page).
let knownSpread: boolean | null = null;

function turnTo(push: () => void, dir: "next" | "prev", spread: boolean) {
  const doc = document as Document & { startViewTransition?: (cb: () => Promise<void>) => unknown };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!doc.startViewTransition || reduce) return push();
  const root = document.documentElement;
  root.dataset.turn = dir;
  root.dataset.spread = spread ? "1" : "0";
  const t = doc.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 1500);
        turned = () => {
          clearTimeout(timer);
          resolve();
        };
        push();
      }),
  ) as { finished?: Promise<void> };
  void t.finished?.finally(() => {
    delete root.dataset.turn;
    delete root.dataset.spread;
  });
}

/**
 * The Mushaf as a book: the page fits the screen with no scrolling (the text
 * takes the largest size that fits), two pages face each other on a wide
 * screen (the odd page on the right), and a page turns like a book page.
 * The Mushaf reads right to left in both languages: the left arrow, the
 * "next" button and a left-to-right swipe go forward, as the left page is
 * lifted onto the right one. The text itself is rendered on the server.
 */
export function MushafBook({ page, total, pages, labels, numberLocale }: { page: number; total: number; pages: BookPage[]; labels: Labels; numberLocale: string }) {
  const router = useRouter();
  const [spread, setSpread] = useState(knownSpread ?? false);
  const [height, setHeight] = useState<number | null>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const num = new Intl.NumberFormat(numberLocale);

  useEffect(() => {
    const mq = window.matchMedia(SPREAD_QUERY);
    const on = () => {
      knownSpread = mq.matches;
      setSpread(mq.matches);
    };
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const first = spread ? page - ((page - 1) % 2) : page;
  const shown = pages.filter((x) => (spread ? x.p === first || x.p === first + 1 : x.p === page));
  const step = spread ? 2 : 1;
  const nextP = first + step <= total ? first + step : null;
  const prevP = first > 1 ? Math.max(1, first - step) : null;
  const pathname = usePathname();
  const href = useCallback((p: number) => pathname.replace(/\/\d+$/, `/${p}`), [pathname]);

  // The new page is on screen: let the page turn finish.
  useEffect(() => {
    turned?.();
    turned = null;
  }, [page]);

  // The room for the page: from the book's top to the bottom of the window.
  useLayoutEffect(() => {
    const measure = () => {
      const el = bookRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      // On a phone the browser's own bar floats over the bottom of the page.
      const bottom = window.matchMedia("(pointer: coarse)").matches ? 76 : 12;
      setHeight(Math.max(420, Math.floor(window.innerHeight - top - bottom)));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Fit each page: the largest text size at which its whole text fits the frame.
  useLayoutEffect(() => {
    const el = bookRef.current;
    if (!el || height === null) return;
    const fit = () => {
      // Measure against the screen's room first.
      el.style.height = `${height}px`;
      el.style.minHeight = "";
      const found: { pageEl: HTMLElement; size: number }[] = [];
      el.querySelectorAll<HTMLElement>(".mushaf-page").forEach((pageEl) => {
        const body = pageEl.querySelector<HTMLElement>(".mushaf-body");
        const text = pageEl.querySelector<HTMLElement>(".mushaf-text");
        if (!body || !text) return;
        const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        const widthCap = pageEl.clientWidth / 15 / rem;
        let lo = MIN_REM;
        let hi = Math.max(MIN_REM, Math.min(MAX_REM, widthCap));
        const fits = (size: number) => {
          pageEl.style.setProperty("--quran-size", `${size}rem`);
          return text.offsetHeight <= body.clientHeight + 1;
        };
        if (!fits(hi)) {
          for (let i = 0; i < 9; i++) {
            const mid = (lo + hi) / 2;
            if (fits(mid)) lo = mid;
            else hi = mid;
          }
          fits(lo);
        }
        found.push({ pageEl, size: fits(hi) ? hi : lo });
      });
      // Facing pages share the smaller size, so the open Mushaf looks even.
      const shared = Math.min(...found.map((x) => x.size));
      let overflows = false;
      found.forEach(({ pageEl }) => {
        pageEl.style.setProperty("--quran-size", `${shared}rem`);
        const body = pageEl.querySelector<HTMLElement>(".mushaf-body");
        const text = pageEl.querySelector<HTMLElement>(".mushaf-text");
        if (body && text && text.offsetHeight > body.clientHeight + 1) overflows = true;
        pageEl.classList.add("is-fitted");
      });
      // A long page on a small screen does not fit even at the smallest size:
      // then the frame grows with its text instead of cutting any line off.
      if (overflows) {
        el.style.height = "auto";
        el.style.minHeight = `${height}px`;
      }
    };
    // Fit again whenever the room or the text changes size. On a first visit
    // the Quran font arrives after the first fit and makes the text taller,
    // so font loading and each text block's own height are watched too.
    let frame = 0;
    const refit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    fit();
    void document.fonts?.ready.then(refit);
    document.fonts?.addEventListener?.("loadingdone", refit);
    const ro = new ResizeObserver(refit);
    ro.observe(el);
    el.querySelectorAll(".mushaf-text").forEach((b) => ro.observe(b));
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      document.fonts?.removeEventListener?.("loadingdone", refit);
    };
  }, [height, spread, page]);

  // Keyboard and swipe page turning.
  useEffect(() => {
    if (nextP) router.prefetch(href(nextP));
    if (prevP) router.prefetch(href(prevP));
    const go = (p: number | null, dir: "next" | "prev") => p && turnTo(() => router.push(href(p), { scroll: false }), dir, spread);
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      if (e.key === "ArrowLeft") go(nextP, "next");
      if (e.key === "ArrowRight") go(prevP, "prev");
    };
    let sx = 0, sy = 0, st = 0;
    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      st = Date.now();
    };
    const onEnd = (e: TouchEvent) => {
      if (!st) return;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      const quick = Date.now() - st < 800;
      st = 0;
      if (!quick || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 2) return;
      if (window.getSelection()?.toString()) return;
      if (dx > 0) go(nextP, "next");
      else go(prevP, "prev");
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd);
    };
  }, [router, href, nextP, prevP, spread]);

  const count = shown.length === 2 ? `${num.format(shown[0].p)}–${num.format(shown[1].p)}` : num.format(page);
  const button = (p: number | null, dir: "next" | "prev") =>
    p ? (
      <a
        href={href(p)}
        rel={dir}
        className="button"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          turnTo(() => router.push(href(p), { scroll: false }), dir, spread);
        }}
      >
        {dir === "next" ? (
          <>
            <Icon name="arrow-left" /> <span dir="auto">{labels.next}</span>
          </>
        ) : (
          <>
            <span dir="auto">{labels.prev}</span> <Icon name="arrow-right" />
          </>
        )}
      </a>
    ) : (
      <span />
    );

  return (
    <>
      <nav className="page-nav" aria-label={labels.nav} dir="ltr">
        {/* The Mushaf turns right to left: the next page sits on the left. */}
        {button(nextP, "next")}
        <span className="page-nav-count" dir="auto">
          {labels.pageOf.replace("{n}", count).replace("{total}", num.format(total))}
        </span>
        {button(prevP, "prev")}
      </nav>
      <div ref={bookRef} className={`mushaf-book${spread ? " is-spread" : ""}`} dir="rtl">
        {shown.map((x, i) => (
          <div key={x.p} className="mushaf-slot" style={{ viewTransitionName: shown.length === 2 && i === 1 ? "mushaf-left" : "mushaf-right" }}>
            {x.body}
          </div>
        ))}
      </div>
      <div className={`mushaf-footers${spread ? " is-spread" : ""}`} dir="rtl">
        {shown.map((x) => (
          <div key={x.p}>{x.footer}</div>
        ))}
      </div>
    </>
  );
}
