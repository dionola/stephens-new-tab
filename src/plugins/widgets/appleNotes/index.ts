import { Config } from "../../types";
import AppleNotes from "./AppleNotes";
import AppleNotesSettings from "./AppleNotesSettings";

const config: Config = {
  key: "widget/apple-notes",
  name: "Apple Notes",
  description: "Recent or pinned notes, quick capture, and Ask Claude about a note.",
  dashboardComponent: AppleNotes,
  settingsComponent: AppleNotesSettings,
};

export default config;
