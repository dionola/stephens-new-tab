import { lazy } from "react";
import { Config } from "../../types";

const Weather = lazy(() => import("./Weather"));
const WeatherSettings = lazy(() => import("./WeatherSettings"));

const config: Config = {
  key: "widget/weather",
  name: "Weather",
  description: "Add a window to see outside.",
  dashboardComponent: Weather,
  settingsComponent: WeatherSettings,
};

export default config;
