import { lazy } from "react";
import { Config } from "../../types";

const DesktopClock = lazy(() => import("./DesktopClock"));
const DesktopClockSettings = lazy(() => import("./DesktopClockSettings"));

const config: Config = {
  key: "widget/desktop-clock",
  name: "Desktop Clock (Rainmeter styles)",
  description: "Minimal clocks inspired by Mond, Simple Clean, Elegant Clock and more.",
  dashboardComponent: DesktopClock,
  settingsComponent: DesktopClockSettings,
};

export default config;
