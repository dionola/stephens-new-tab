import { lazy } from "react";
import { Config } from "../../types";

const Todo = lazy(() => import("./Todo"));
const TodoSettings = lazy(() => import("./TodoSettings"));

const config: Config = {
  key: "widget/todo",
  name: "Todos",
  description: "Add reminders to procrastinate.",
  dashboardComponent: Todo,
  settingsComponent: TodoSettings,
};

export default config;
