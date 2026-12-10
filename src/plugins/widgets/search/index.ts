import { lazy } from "react";
import { Config } from "../../types";

const SearchSettings = lazy(() => import("./SearchSettings"));
const Search = lazy(() => import("./Search"));

const config: Config = {
  key: "widget/search",
  name: "Search Box",
  description: "Move your URL bar.",
  dashboardComponent: Search,
  settingsComponent: SearchSettings,
};

export default config;
