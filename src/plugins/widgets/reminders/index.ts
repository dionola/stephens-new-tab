import { Config } from "../../types";
import Reminders from "./Reminders";
import RemindersSettings from "./RemindersSettings";

const config: Config = {
  key: "widget/reminders",
  name: "Apple Reminders",
  description: "Your open reminders — tick them off or add new ones.",
  dashboardComponent: Reminders,
  settingsComponent: RemindersSettings,
};

export default config;
