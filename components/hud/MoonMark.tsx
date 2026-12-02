/** Astralune mark: a crescent over a low horizon line. */
export function MoonMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 24" className={className} aria-hidden fill="currentColor">
      <path d="M17.5 2.2a8.6 8.6 0 1 0 6.9 13.4A7 7 0 1 1 17.5 2.2Z" />
      <rect x="2" y="20" width="28" height="2" />
    </svg>
  );
}
