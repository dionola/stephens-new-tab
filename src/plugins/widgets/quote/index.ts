import { lazy } from "react";
import { Config } from "../../types";

const QuoteSettings = lazy(() => import("./QuoteSettings"));
const Quote = lazy(() => import("./Quote"));

const config: Config = {
  key: "widget/quote",
  name: "Quotes",
  description: "Be inspired (or not, there's categories).",
  dashboardComponent: Quote,
  settingsComponent: QuoteSettings,
};

export default config;
