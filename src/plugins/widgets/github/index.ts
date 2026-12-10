import { lazy } from "react";
import { Config } from "../../types";

const GitHubCalendarWidget = lazy(() => import("./GitHub"));
const GitHubSettings = lazy(() => import("./GitHubSettings"));

const config: Config = {
  key: "widget/github",
  name: "GitHub Calendar",
  description: "Get motivated by green squares.",
  dashboardComponent: GitHubCalendarWidget,
  settingsComponent: GitHubSettings,
};

export default config;
