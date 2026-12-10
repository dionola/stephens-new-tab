/**
 * Error reporting. Upstream Tabliss sends crashes to the original author's
 * Sentry project; this personal fork keeps everything local (no network) and
 * just logs, which also keeps ~300 KiB of Sentry out of the bundle.
 */
export function register(): void {
  window.addEventListener("unhandledrejection", (e) => console.error("[tabliss] unhandled rejection", e.reason));
}

export function capture(error: Error): void {
  console.error("[tabliss] plugin crashed", error);
}
