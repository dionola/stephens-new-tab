import { lazy } from "react";
import { Config } from "../../types";

const Gradient = lazy(() => import("./Gradient"));
const GradientSettings = lazy(() => import("./GradientSettings"));

const config: Config = {
  key: "background/gradient",
  name: "Colour Gradient",
  description: "Add more splashes of colour.",
  dashboardComponent: Gradient,
  settingsComponent: GradientSettings,
};

export default config;
