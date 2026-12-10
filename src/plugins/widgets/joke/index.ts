import { lazy } from "react";
import { Config } from "../../types";

const JokeSettings = lazy(() => import("./JokeSettings"));
const Joke = lazy(() => import("./Joke"));

const config: Config = {
  key: "widget/joke",
  name: "Jokes",
  description: "Some amusement or laughter",
  dashboardComponent: Joke,
  settingsComponent: JokeSettings,
};

export default config;
