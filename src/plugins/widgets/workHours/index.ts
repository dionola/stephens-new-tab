import { lazy } from "react";
import { Config } from "../../types";

const WorkHours = lazy(() => import("./WorkHours"));
const WorkHoursSettings = lazy(() => import("./WorkHoursSettings"));

const config: Config = {
  key: "widget/workHours",
  name: "Work Hours",
  description: "Count down the working hours.",
  dashboardComponent: WorkHours,
  settingsComponent: WorkHoursSettings,
};

export default config;
