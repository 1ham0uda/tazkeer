"use client";

import { Icon } from "@/components/Icon";
import { usePlayer } from "./AudioDock";
import { play, toggle } from "./player";

/** Play/pause for one surah with one reciter, reflecting what the shared player is doing. */
export function PlayIconButton({ surah, reciter, playLabel, pauseLabel }: { surah: number; reciter: string; playLabel: string; pauseLabel: string }) {
  const s = usePlayer();
  const here = s.active && s.reciter === reciter && s.pos?.surah === surah;
  const playing = here && (s.playing || s.loading);
  return (
    <button
      type="button"
      className="icon-button"
      aria-label={playing ? pauseLabel : playLabel}
      aria-pressed={here ? playing : undefined}
      onClick={() => (here ? toggle() : void play({ surah, reciter }))}
    >
      <Icon name={playing ? "pause" : "play"} />
    </button>
  );
}
