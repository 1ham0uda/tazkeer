"use client";

import { Icon } from "@/components/Icon";
import { OPEN_EVENT } from "./store";

/** The "?" in the header of every page. */
export function GuideButton({ label }: { label: string }) {
  return (
    <button type="button" className="icon-button guide-button" aria-label={label} title={label} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      <Icon name="help" size={20} />
    </button>
  );
}
