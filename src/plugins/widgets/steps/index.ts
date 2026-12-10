import { lazy } from "react";
import { Config } from "../../types";

const Steps = lazy(() => import("./Steps"));
const StepsSettings = lazy(() => import("./Settings"));

const config: Config = {
  key: "widget/steps",
  name: "Steps (Garmin)",
  description: "Today's steps, goal ring and the last 7 days from Garmin Connect.",
  dashboardComponent: Steps,
  settingsComponent: StepsSettings,
};

export default config;
