import { lazy } from "react";
import { Config } from "../../types";

const TimeSettings = lazy(() => import("./TimeSettings"));
const Time = lazy(() => import("./Time"));

const config: Config = {
  key: "widget/time",
  name: "Time",
  description: "Be on time.",
  dashboardComponent: Time,
  settingsComponent: TimeSettings,
};

export default config;
