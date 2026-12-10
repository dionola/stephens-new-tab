import { lazy } from "react";
import { Config } from "../../types";

const ImageSettings = lazy(() => import("./ImageSettings"));
const Image = lazy(() => import("./Image"));

const config: Config = {
  key: "background/image",
  name: "Upload Images",
  description: "See your own images.",
  dashboardComponent: Image,
  settingsComponent: ImageSettings,
  supportsBackdrop: true,
};

export default config;
