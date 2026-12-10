import { lazy } from "react";
import { Config } from "../../types";

const NbaSettings = lazy(() => import("./NbaSettings"));
const Nba = lazy(() => import("./Nba"));

const config: Config = {
  key: "widget/nba",
  name: "NBA Scores",
  description: "Keep up to date with today's NBA games.",
  dashboardComponent: Nba,
  settingsComponent: NbaSettings,
};

export default config;
