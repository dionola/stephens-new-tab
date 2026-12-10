import { lazy } from "react";
import { Config } from "../../types";

const Greeting = lazy(() => import("./Greeting"));
const GreetingSettings = lazy(() => import("./GreetingSettings"));

const config: Config = {
  key: "widget/greeting",
  name: "Greeting",
  description: "Be personally greeted all day.",
  dashboardComponent: Greeting,
  settingsComponent: GreetingSettings,
};

export default config;
