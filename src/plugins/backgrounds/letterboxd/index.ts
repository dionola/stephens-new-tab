import { Config } from "../../types";
import Letterboxd from "./Letterboxd";
import LetterboxdSettings from "./LetterboxdSettings";

const config: Config = {
  key: "background/letterboxd",
  name: "Letterboxd Watchlist",
  description: "Backdrops from films you want to watch next.",
  dashboardComponent: Letterboxd,
  settingsComponent: LetterboxdSettings,
  supportsBackdrop: true,
};

export default config;
