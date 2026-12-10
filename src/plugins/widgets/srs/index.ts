import { Config } from "../../types";
import Srs from "./Srs";
import SrsSettings from "./SrsSettings";

const config: Config = {
  key: "widget/srs",
  name: "Flashcards (SRS)",
  description: "Spaced-repetition review on every new tab. JLPT N5 kanji built in; import your own or use Anki.",
  dashboardComponent: Srs,
  settingsComponent: SrsSettings,
};

export default config;
