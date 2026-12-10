import { lazy } from "react";
import { Config } from "../../types";

const Js = lazy(() => import("./Js"));
const JsSettings = lazy(() => import("./JsSettings"));

const config: Config = {
  key: "widget/js",
  name: "Custom JS",
  description: "Program in your program.",
  dashboardComponent: Js,
  settingsComponent: JsSettings,
};

export default config;
