import { lazy } from "react";
import { Config } from "../../types";

const Reminders = lazy(() => import("./Reminders"));
const RemindersSettings = lazy(() => import("./RemindersSettings"));

const config: Config = {
  key: "widget/reminders",
  name: "Apple Reminders",
  description: "Your open reminders — tick them off or add new ones.",
  dashboardComponent: Reminders,
  settingsComponent: RemindersSettings,
};

export default config;
