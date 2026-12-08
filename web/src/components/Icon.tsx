/**
 * Line icons drawn for the site (1.8px strokes, round caps, currentColor) so
 * no control depends on emoji or font symbols.
 *
 * "start"/"end" arrows and chevrons follow the reading direction of the
 * element they sit in (mirrored with :dir(rtl)); "left"/"right" never mirror.
 */
type Name = "arrow-start" | "arrow-end" | "arrow-left" | "arrow-right" | "chevron-start" | "chevron-end" | "text-smaller" | "text-larger";

const paths: Record<Name, React.ReactNode> = {
  "arrow-right": <path d="M5 12h14M13 6l6 6-6 6" />,
  "arrow-left": <path d="M19 12H5M11 6l-6 6 6 6" />,
  "arrow-end": <path d="M5 12h14M13 6l6 6-6 6" />,
  "arrow-start": <path d="M19 12H5M11 6l-6 6 6 6" />,
  "chevron-end": <path d="m9 6 6 6-6 6" />,
  "chevron-start": <path d="m15 6-6 6 6 6" />,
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
