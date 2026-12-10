import { Config } from "../../types";
import Spotify from "./Spotify";
import SpotifySettings from "./SpotifySettings";

const config: Config = {
  key: "widget/spotify",
  name: "Spotify Now Playing",
  description: "What's playing in the Spotify app, with controls.",
  dashboardComponent: Spotify,
  settingsComponent: SpotifySettings,
};

export default config;
