import { lazy } from "react";
import { Config } from "../../types";

const AskClaude = lazy(() => import("./AskClaude"));
const AskClaudeSettings = lazy(() => import("./AskClaudeSettings"));

const config: Config = {
  key: "widget/ask-claude",
  name: "Ask Claude",
  description: "Chat with Claude from your new tab. It can see your reminders, notes, calendar and more.",
  dashboardComponent: AskClaude,
  settingsComponent: AskClaudeSettings,
};

export default config;
