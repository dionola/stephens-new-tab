import type { Browser } from "webextension-polyfill";

declare global {
  const BUILD_TARGET: "chromium" | "firefox" | "web";
  const DEV: boolean;
  /** The website's live demo build (companion simulated in the page). */
  const DEMO: boolean;
  const GIPHY_API_KEY: string;
  const UNSPLASH_API_KEY: string;
  const VERSION: string;

  const browser: Browser;
}
