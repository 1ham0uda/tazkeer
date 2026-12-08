// Framed-page mark copied from design/identity/logos/mark-warm-archive-light.svg
// (draft pending owner review). Strokes follow the current text colour so the
// mark works in both themes; the reminder point keeps the clay accent.
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <path d="M28 12h34l17 17v51a8 8 0 0 1-8 8H29a8 8 0 0 1-8-8V20a8 8 0 0 1 7-8Z" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <path d="M62 13v16h16" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <path d="M36 48h28M36 60h21M36 72h28" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <circle cx="69" cy="25" r="4.5" fill="var(--color-brand-accent)" />
    </svg>
  );
}
