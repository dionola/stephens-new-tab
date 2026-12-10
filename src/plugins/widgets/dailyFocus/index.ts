import { lazy } from "react";
import { Config } from "../../types";

const DailyFocus = lazy(() => import("./DailyFocus"));
const DailyFocusSettings = lazy(() => import("./DailyFocusSettings"));

const config: Config = {
  key: "widget/daily-focus",
  name: "Daily Focus",
  description: "Set one main focus for today. Claude can set it too.",
  dashboardComponent: DailyFocus,
  settingsComponent: DailyFocusSettings,
};

export default config;
