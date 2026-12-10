// Apex brand mark — a minimal geometric peak (three ascending facets) paired
// with the wordmark. Built as inline SVG so it stays crisp at any size and
// inherits the design system's ink / signal-blue palette.
// `variant="light"` forces the paper-colored facet regardless of the
// site-wide dark-mode toggle — for use on permanently dark surfaces
// (e.g. the Login/Signup brand panel), where the default ink/paper
// swap would make the mark blend into the background.
export default function Logo({ className = '', showWordmark = true, size = 28, variant = 'auto' }) {
  const leftFacetClass = variant === 'light' ? 'text-paper' : 'text-ink dark:text-paper'
  const notchClass = variant === 'light' ? 'text-ink' : 'text-paper dark:text-ink'
  const wordmarkClass = variant === 'light' ? 'text-paper' : ''

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="apexFace" x1="20" y1="4" x2="20" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7C9CFF" />
            <stop offset="100%" stopColor="#2E5CFF" />
          </linearGradient>
        </defs>
        {/* left facet */}
        <path d="M20 4L4 34H18L20 4Z" fill="currentColor" className={leftFacetClass} />
        {/* right facet — the signal-blue face catching the light */}
        <path d="M20 4L36 34H22L20 4Z" fill="url(#apexFace)" />
        {/* summit notch */}
        <path d="M20 4L24 12H16L20 4Z" fill="currentColor" className={notchClass} fillOpacity="0.9" />
      </svg>
      {showWordmark && (
        <span className={`font-display font-semibold text-xl tracking-tightest ${wordmarkClass}`}>
          Apex<span className="text-signal">.</span>
        </span>
      )}
    </span>
  )
}
