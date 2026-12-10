import { lazy } from "react";
import { Config } from "../../types";

const Letterboxd = lazy(() => import("./Letterboxd"));
const LetterboxdSettings = lazy(() => import("./LetterboxdSettings"));

const config: Config = {
  key: "background/letterboxd",
  name: "Letterboxd Watchlist",
  description: "Backdrops from films you want to watch next.",
  dashboardComponent: Letterboxd,
  settingsComponent: LetterboxdSettings,
  supportsBackdrop: true,
};

export default config;
