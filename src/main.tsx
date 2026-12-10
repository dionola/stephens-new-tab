import "./legacyRun";
import React from "react";
import { createRoot } from "react-dom/client";
import { register as registerErrorHandler } from "./errorHandler";
import { register as registerServiceWorker } from "./serviceWorker";
import Root from "./views/Root";
import { installTestHooks } from "./testHooks";

installTestHooks();

// Register error handler
if (!DEV) {
  registerErrorHandler();
}

// Render app into root element. The website demo first simulates the companion.
const render = () => createRoot(document.getElementById("root")!).render(<Root />);
if (DEMO) import("./demo/demo").then((m) => (m.installDemo(), render()));
else render();

// Register service worker on web
if (!DEV && !DEMO && BUILD_TARGET === "web") {
  registerServiceWorker();
}
