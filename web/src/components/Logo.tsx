// Arched-page mark, v2 (owner-chosen design, 9 December 2026), copied from
// design/identity/logos/v2/mark-light.svg. Strokes follow the current text
// colour so the mark works in both themes; the reminder point keeps the clay accent.
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="14 5 72 83" aria-hidden="true" focusable="false">
      <path
        d="M50 9C53 15 58 18.5 65 21.5C74 25.2 80 29.5 80 37V77A7 7 0 0 0 73 84H27A7 7 0 0 0 20 77V37C20 29.5 26 25.2 35 21.5C42 18.5 47 15 50 9Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M35 47H65M35 57.5H65M35 68H58" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
      <circle cx="63" cy="34" r="5.2" fill="var(--color-brand-accent)" />
    </svg>
  );
}
