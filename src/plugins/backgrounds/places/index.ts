import { lazy } from "react";
import { Config } from "../../types";

const Places = lazy(() => import("./Places"));
const PlacesSettings = lazy(() => import("./PlacesSettings"));

const config: Config = {
  key: "background/places",
  name: "Places & Photography",
  description: "Featured photos of countries, cities, architecture and nature.",
  dashboardComponent: Places,
  settingsComponent: PlacesSettings,
  supportsBackdrop: true,
};

export default config;
