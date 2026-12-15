/**
 * Line icons drawn for the site (1.8px strokes, round caps, currentColor) so
 * no control depends on emoji or font symbols.
 *
 * "start"/"end" arrows and chevrons follow the reading direction of the
 * element they sit in (mirrored with :dir(rtl)); "left"/"right" never mirror.
 */
type Name = "arrow-start" | "arrow-end" | "arrow-left" | "arrow-right" | "chevron-start" | "chevron-end" | "text-smaller" | "text-larger" | "reset" | "check" | "sun" | "moon" | "search" | "copy" | "beads" | "play" | "pause" | "skip-next" | "skip-prev" | "close" | "sliders" | "headphones" | "calendar" | "eye" | "eye-off" | "dashboard" | "help";

const paths: Record<Name, React.ReactNode> = {
  "arrow-right": <path d="M5 12h14M13 6l6 6-6 6" />,
  "arrow-left": <path d="M19 12H5M11 6l-6 6 6 6" />,
  "arrow-end": <path d="M5 12h14M13 6l6 6-6 6" />,
  "arrow-start": <path d="M19 12H5M11 6l-6 6 6 6" />,
  "chevron-end": <path d="m9 6 6 6-6 6" />,
  "chevron-start": <path d="m15 6-6 6 6 6" />,
  reset: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4.5 4.5v4h4" />
    </>
  ),
  dashboard: (
    <>
      <path d="M4 4.5v15h16" />
      <path d="M8.5 16v-4M13 16V7.5M17.5 16v-6" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.4 9.6a2.7 2.7 0 1 1 3.9 2.5c-.9.5-1.3 1-1.3 1.9M12 17v.2" />
    </>
  ),
  eye: (
    <>
      <path d="M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  "eye-off": (
    <>
      <path d="M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12Z" />
      <circle cx="12" cy="12" r="2.8" />
      <path d="M4.5 4.5l15 15" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14" rx="2.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  moon: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />,
  beads: (
    <>
      <circle cx="12" cy="4.5" r="2" />
      <circle cx="17.3" cy="7.2" r="2" />
      <circle cx="18.5" cy="13" r="2" />
      <circle cx="6.7" cy="7.2" r="2" />
      <circle cx="5.5" cy="13" r="2" />
      <path d="M7.5 16.5 12 21l4.5-4.5" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" />
      <path d="M15.5 8.5v-2A2 2 0 0 0 13.5 4.5h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </>
  ),
  // Media controls keep their usual orientation in both directions.
  play: <path d="M7.5 5.5v13l11-6.5-11-6.5Z" />,
  pause: <path d="M8.5 5.5v13M15.5 5.5v13" />,
  "skip-next": <path d="M5.5 6.5v11l8-5.5-8-5.5ZM18 6v12" />,
  "skip-prev": <path d="M18.5 6.5v11l-8-5.5 8-5.5ZM6 6v12" />,
  close: <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />,
  sliders: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  headphones: (
    <>
      <path d="M4.5 16v-3.5a7.5 7.5 0 0 1 15 0V16" />
      <rect x="3.5" y="14" width="4" height="6" rx="1.5" />
      <rect x="16.5" y="14" width="4" height="6" rx="1.5" />
    </>
  ),
  "text-smaller": (
    <>
      <path d="M3.5 19 8 7l4.5 12M5.2 15h5.6" />
      <path d="M15.5 12h5" />
    </>
  ),
  "text-larger": (
    <>
      <path d="M2.5 20 8 5l5.5 15M4.6 15h6.8" />
      <path d="M15.5 12h5M18 9.5v5" />
    </>
  ),
};

const mirrored = new Set<Name>(["arrow-start", "arrow-end", "chevron-start", "chevron-end"]);

export function Icon({ name, size = 18, className = "" }: { name: Name; size?: number; className?: string }) {
  return (
    <svg
      className={`icon${mirrored.has(name) ? " icon-flip" : ""}${className ? ` ${className}` : ""}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}
