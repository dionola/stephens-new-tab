import { Config } from "../../types";
import Places from "./Places";
import PlacesSettings from "./PlacesSettings";

const config: Config = {
  key: "background/places",
  name: "Places & Photography",
  description: "Featured photos of countries, cities, architecture and nature.",
  dashboardComponent: Places,
  settingsComponent: PlacesSettings,
  supportsBackdrop: true,
};

export default config;
