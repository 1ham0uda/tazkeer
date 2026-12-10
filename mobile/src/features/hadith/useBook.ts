// Loads a book's index: from the phone when it is downloaded (checked again on
// open), otherwise from the website (checked against the manifest, kept in memory).
import type { BookInfo } from "@tazkeer/core/hadith/pack";
import { useEffect, useState } from "react";
import { HadithPackError, installedBook, onlineBook, useInstalled, type Installed, type PackError } from "./pack";

export type BookSource = { version: string; manifest: Installed["manifest"]; online: boolean };
export type BookState = { status: "loading" } | { status: "missing" } | { status: "error"; code: PackError } | { status: "ready"; book: BookInfo; source: BookSource };

export function useBook(slug: string): BookState & { retry: () => void } {
  const installed = useInstalled();
  const mine = installed?.[slug];
  const [state, setState] = useState<BookState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!installed) return;
    let live = true;
    const fail = (e: unknown) => live && setState({ status: "error", code: e instanceof HadithPackError ? e.code : "damaged" });
    if (mine) {
      installedBook(slug, mine.version)
        .then((book) => live && setState(book ? { status: "ready", book, source: { version: mine.version, manifest: mine.manifest, online: false } } : { status: "missing" }))
        .catch(fail);
    } else {
      setState({ status: "loading" });
      onlineBook(slug)
        .then((r) => live && setState(r ? { status: "ready", book: r.book, source: { version: r.version, manifest: r.manifest, online: true } } : { status: "missing" }))
        .catch(fail);
    }
    return () => {
      live = false;
    };
  }, [installed, mine, slug, attempt]);
  return { ...state, retry: () => setAttempt((n) => n + 1) };
}
