import { lazy } from "react";
import { Config } from "../../types";

const Spotify = lazy(() => import("./Spotify"));
const SpotifySettings = lazy(() => import("./SpotifySettings"));

const config: Config = {
  key: "widget/spotify",
  name: "Spotify Now Playing",
  description: "What's playing in the Spotify app, with controls.",
  dashboardComponent: Spotify,
  settingsComponent: SpotifySettings,
};

export default config;
