/**
 * Error reporting: kept local (no network), just logged.
 */
export function register(): void {
  window.addEventListener("unhandledrejection", (e) => console.error("[newtab] unhandled rejection", e.reason));
}

export function capture(error: Error): void {
  console.error("[newtab] plugin crashed", error);
}
