"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { localDate } from "@/features/tracker/definitions";
import { isDone, mark, useTracker } from "@/features/tracker/store";
import { hadithId } from "./ids";

type Labels = { read: string; readLabel: string; copy: string; copied: string; link: string };

/** "Read" toggle (tracker, ADR 0008), copy with source, and a link to this hadith. */
export function HadithActions({ slug, n, numberLabel, copyText, labels }: { slug: string; n: number; numberLabel: string; copyText: string; labels: Labels }) {
  const { entries, ready } = useTracker();
  const [copied, setCopied] = useState(false);
  const key = { kind: "hadith", ref: hadithId(slug, n), period: "" } as const;
  const done = ready && isDone(entries, key);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${copyText}\n${window.location.origin}${window.location.pathname}#h${n}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked: nothing to do
    }
  }

  return (
    <div className="hadith-actions">
      <a className="hadith-num" href={`#h${n}`} title={labels.link}>
        {numberLabel}
      </a>
      <span className="hadith-tools">
        <button type="button" className="chip-button" onClick={copy} aria-live="polite">
          {copied ? <Icon name="check" size={15} /> : <Icon name="copy" size={15} />}
          {copied ? labels.copied : labels.copy}
        </button>
        <button
          type="button"
          className={`chip-button read-toggle${done ? " is-done" : ""}`}
          aria-pressed={done}
          aria-label={labels.readLabel}
          disabled={!ready}
          onClick={() => mark({ ...key, on: localDate() }, !done)}
        >
          <Icon name="check" size={15} />
          {labels.read}
        </button>
      </span>
    </div>
  );
}
