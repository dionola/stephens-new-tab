import { lazy } from "react";
import { Config } from "../../types";

const SpotifyBackground = lazy(() => import("./SpotifyBackground"));
const Settings = lazy(() => import("./Settings"));

const config: Config = {
  key: "background/spotify",
  name: "Spotify Now Playing",
  description: "Your current track's artwork as the background.",
  dashboardComponent: SpotifyBackground,
  settingsComponent: Settings,
};

export default config;
