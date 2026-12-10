import { Config } from "../../types";
import AskClaude from "./AskClaude";
import AskClaudeSettings from "./AskClaudeSettings";

const config: Config = {
  key: "widget/ask-claude",
  name: "Ask Claude",
  description: "Chat with Claude from your new tab. It can see your reminders, notes, calendar and more.",
  dashboardComponent: AskClaude,
  settingsComponent: AskClaudeSettings,
};

export default config;
