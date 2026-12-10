import { lazy } from "react";
import { Config } from "../../types";

const GiphySettings = lazy(() => import("./GiphySettings"));
const Giphy = lazy(() => import("./Giphy"));

const config: Config = {
  key: "background/giphy",
  name: "GIPHY",
  description: "Hurt your eyes in every new tab.",
  dashboardComponent: Giphy,
  settingsComponent: GiphySettings,
  supportsBackdrop: true,
};

export default config;
