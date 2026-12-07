/**
 * Pesan Cikgu logo mark — same drawing as app/icon.svg (the browser tab icon).
 * Use it anywhere the logo appears so every page matches.
 *
 *   <BrandMark />            40px (header, sidebars)
 *   <BrandMark size={32} />  smaller
 */
export function BrandMark({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label="Pesan Cikgu"
    >
      <rect width="64" height="64" rx="16" fill="#6D28D9" />
      <path
        d="M16 18h32a6 6 0 0 1 6 6v16a6 6 0 0 1-6 6H30l-9 8v-8h-5a6 6 0 0 1-6-6V24a6 6 0 0 1 6-6z"
        fill="#FFFFFF"
      />
      <rect x="20" y="27" width="24" height="4" rx="2" fill="#6D28D9" />
      <rect x="20" y="35" width="15" height="4" rx="2" fill="#6D28D9" />
      <circle cx="52" cy="14" r="8" fill="#FFC83D" stroke="#6D28D9" strokeWidth="3" />
    </svg>
  );
}
