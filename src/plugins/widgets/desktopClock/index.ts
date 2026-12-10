import { Config } from "../../types";
import DesktopClock from "./DesktopClock";
import DesktopClockSettings from "./DesktopClockSettings";

const config: Config = {
  key: "widget/desktop-clock",
  name: "Desktop Clock (Rainmeter styles)",
  description: "Minimal clocks inspired by Mond, Simple Clean, Elegant Clock and more.",
  dashboardComponent: DesktopClock,
  settingsComponent: DesktopClockSettings,
};

export default config;
