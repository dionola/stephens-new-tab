import { lazy } from "react";
import { Config } from "../../types";

const CssSettings = lazy(() => import("./CssSettings"));
const Css = lazy(() => import("./Css"));

const config: Config = {
  key: "widget/css",
  name: "Custom CSS",
  description: "Make your new tab more style-ish (advanced users).",
  dashboardComponent: Css,
  settingsComponent: CssSettings,
};

export default config;
