"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Keyboard and swipe page turning. The Mushaf reads right to left in both
 * interface languages, so the left arrow and a left-to-right swipe go forward.
 */
export function PageFlip({ prev, next }: { prev: string | null; next: string | null }) {
  const router = useRouter();

  useEffect(() => {
    if (next) router.prefetch(next);
    if (prev) router.prefetch(prev);
    const go = (href: string | null) => href && router.push(href);

    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      if (e.key === "ArrowLeft") go(next);
      if (e.key === "ArrowRight") go(prev);
    };

    let startX = 0, startY = 0, startT = 0;
    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startT = Date.now();
    };
    const onEnd = (e: TouchEvent) => {
      if (!startT) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      const quick = Date.now() - startT < 800;
      startT = 0;
      if (!quick || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2) return;
      if (window.getSelection()?.toString()) return;
      go(dx > 0 ? next : prev);
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd);
    };
  }, [router, prev, next]);

  return null;
}
