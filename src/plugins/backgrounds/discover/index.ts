import { lazy } from "react";
import { Config } from "../../types";

const Discover = lazy(() => import("./Discover"));
const DiscoverSettings = lazy(() => import("./Settings"));

const config: Config = {
  key: "background/discover",
  name: "Discover (surprise me)",
  description: "A different treat every tab: countries, art, space, history, words, kanji and your day.",
  dashboardComponent: Discover,
  settingsComponent: DiscoverSettings,
};

export default config;
