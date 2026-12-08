"use client";

import { useEffect } from "react";
import { Icon } from "@/components/Icon";
import { usePlayer } from "./AudioDock";
import { loadReciters, play } from "./player";

/** Whether this server has any recitations; loads the reciter list once per tab. */
export function useHasReciters(): boolean {
  const s = usePlayer();
  useEffect(() => {
    void loadReciters();
  }, []);
  return !!s.reciters?.length;
}

/** Starts recitation from an ayah with the reader's chosen (or a given) reciter. Hidden when no audio is available. */
export function ListenButton({ surah, ayah = 1, reciter, label, primary }: { surah: number; ayah?: number; reciter?: string; label: string; primary?: boolean }) {
  if (!useHasReciters()) return null;
  return (
    <button type="button" className={`button${primary ? " button-primary" : ""}`} onClick={() => void play({ surah, ayah, reciter })}>
      <Icon name="play" /> {label}
    </button>
  );
}
