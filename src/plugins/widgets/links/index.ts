import { lazy } from "react";
import { Config } from "../../types";

const Links = lazy(() => import("./Links"));
const LinksSettings = lazy(() => import("./LinksSettings"));

const config: Config = {
  key: "widget/links",
  name: "Quick Links",
  description: "I heard you like bookmarks.",
  dashboardComponent: Links,
  settingsComponent: LinksSettings,
};

export default config;
