"use client";

import { useState, type ComponentProps } from "react";
import { Icon } from "@/components/Icon";
import type { Dictionary } from "@/i18n/dictionaries";

/** A password field with an eye that shows or hides what was typed. Hidden every time the page opens. */
export function PasswordInput({ t, ...input }: Omit<ComponentProps<"input">, "type" | "dir"> & { t: Dictionary["account"] }) {
  const [shown, setShown] = useState(false);
  const label = shown ? t.hidePassword : t.showPassword;
  return (
    // Passwords are written left to right in both languages, so the eye is always on the right.
    <div className="password-input" dir="ltr">
      <input {...input} type={shown ? "text" : "password"} dir="ltr" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      <button type="button" onClick={() => setShown(!shown)} aria-label={label} title={label} aria-controls={input.id}>
        <Icon name={shown ? "eye-off" : "eye"} size={22} />
      </button>
    </div>
  );
}
