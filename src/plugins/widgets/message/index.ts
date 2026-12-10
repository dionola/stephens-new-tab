import { lazy } from "react";
import { Config } from "../../types";

const Message = lazy(() => import("./Message"));
const MessageSettings = lazy(() => import("./MessageSettings"));

const config: Config = {
  key: "widget/message",
  name: "Message",
  description: "Add your own text.",
  dashboardComponent: Message,
  settingsComponent: MessageSettings,
};

export default config;
