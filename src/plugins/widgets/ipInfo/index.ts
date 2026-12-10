import { lazy } from "react";
import { Config } from "../../types";

const IpInfo = lazy(() => import("./IpInfo"));
const IpInfoSettings = lazy(() => import("./IpInfoSettings"));

const config: Config = {
  key: "widget/ipInfo",
  name: "IP Info",
  description: "Displays data on your IP and location",
  dashboardComponent: IpInfo,
  settingsComponent: IpInfoSettings,
};

export default config;
