// Loads an installed book's index (checked again on open).
import type { BookInfo } from "@tazkeer/core/hadith/pack";
import { useEffect, useState } from "react";
import { HadithPackError, installedBook, useInstalled, type Installed, type PackError } from "./pack";

export type BookState = { status: "loading" } | { status: "missing" } | { status: "error"; code: PackError } | { status: "ready"; book: BookInfo; installed: Installed };

export function useBook(slug: string): BookState {
  const installed = useInstalled();
  const mine = installed?.[slug];
  const [state, setState] = useState<BookState>({ status: "loading" });
  useEffect(() => {
    if (!installed) return;
    if (!mine) return setState({ status: "missing" });
    let live = true;
    installedBook(slug, mine.version)
      .then((book) => live && setState(book ? { status: "ready", book, installed: mine } : { status: "missing" }))
      .catch((e) => live && setState({ status: "error", code: e instanceof HadithPackError ? e.code : "damaged" }));
    return () => {
      live = false;
    };
  }, [installed, mine, slug]);
  return state;
}
