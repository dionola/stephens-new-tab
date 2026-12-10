import { lazy } from "react";
import { Config } from "../../types";

const Colour = lazy(() => import("./Colour"));
const ColourSettings = lazy(() => import("./ColourSettings"));

const config: Config = {
  key: "background/colour",
  name: "Solid Colour",
  description: "Add a splash of colour.",
  dashboardComponent: Colour,
  settingsComponent: ColourSettings,
};

export default config;
