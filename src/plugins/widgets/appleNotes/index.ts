import { lazy } from "react";
import { Config } from "../../types";

const AppleNotes = lazy(() => import("./AppleNotes"));
const AppleNotesSettings = lazy(() => import("./AppleNotesSettings"));

const config: Config = {
  key: "widget/apple-notes",
  name: "Apple Notes",
  description: "Recent or pinned notes, quick capture, and Ask Claude about a note.",
  dashboardComponent: AppleNotes,
  settingsComponent: AppleNotesSettings,
};

export default config;
