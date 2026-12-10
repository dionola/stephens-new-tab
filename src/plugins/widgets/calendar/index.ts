import { lazy } from "react";
import { Config } from "../../types";

const Calendar = lazy(() => import("./Calendar"));
const CalendarSettings = lazy(() => import("./CalendarSettings"));

const config: Config = {
  key: "widget/apple-calendar",
  name: "Calendar",
  description: "Today's agenda from macOS Calendar (iCloud, Google, Outlook accounts).",
  dashboardComponent: Calendar,
  settingsComponent: CalendarSettings,
};

export default config;
