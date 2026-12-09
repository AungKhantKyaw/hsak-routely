/**
 * Routely logo mark: a map pin trailing a dotted route to a destination dot.
 * Rendered in `currentColor` so it inherits the surrounding text color
 * (white on the emerald gradient tile). The pin's center dot is deep emerald.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle cx="27" cy="25" r="16" fill="currentColor" />
      <polygon points="17,35 37,35 27,54" fill="currentColor" />
      <circle cx="27" cy="25" r="6.5" fill="#047857" />
      <path
        d="M13 55 C22 61 36 60 45 55"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="0.1 7"
      />
      <circle cx="52" cy="52" r="4" fill="currentColor" />
    </svg>
  );
}
