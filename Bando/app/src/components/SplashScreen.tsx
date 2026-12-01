/**
 * SplashScreen
 *
 * Full-screen loading screen shown while auth is resolving.
 * Uses the same markup and `vb-splash*` classes as the static splash in
 * index.html (styles live there), so the handoff from the pre-React splash
 * to this one is visually seamless.
 */
export function SplashScreen() {
  return (
    <div className="vb-splash" role="status" aria-label="Loading Vault Banco">
      <div className="vb-splash-badge">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
          <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
        </svg>
      </div>
      <p className="vb-splash-name">Vault Banco</p>
      <div className="vb-splash-bar" />
    </div>
  );
}
