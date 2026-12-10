import { lazy } from "react";
import { Config } from "../../types";

const UnsplashSettings = lazy(() => import("./UnsplashSettings"));
const Unsplash = lazy(() => import("./Unsplash"));

const config: Config = {
  key: "background/unsplash",
  name: "Unsplash",
  description: "Who has time to find their own images.",
  dashboardComponent: Unsplash,
  settingsComponent: UnsplashSettings,
  supportsBackdrop: true,
};

export default config;
