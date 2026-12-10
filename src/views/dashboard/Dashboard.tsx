import React from "react";
import { db } from "../../db/state";
import { useValue } from "../../lib/db/react";
import Background from "./Background";
import "./Dashboard.sass";
import Overlay from "./Overlay";
import Widgets from "./Widgets";
import { useTheme } from "../../theme/ThemeApplier";
import { useAmbience } from "../../plus/AmbienceLayer";
import Palette from "../../plus/palette/Palette";
import AutoShuffle from "../../plus/AutoShuffleRunner";

const Dashboard: React.FC = () => {
  const background = useValue(db, "background");
  const theme = (background.display.luminosity ?? 0) > 0 ? "light" : "dark";
  const plus = useTheme();
  const ambience = useAmbience();

  // Set init theme for pre settings load (see `target/<target>/index.html`)
  React.useEffect(() => {
    localStorage.setItem("theme", theme);
  }, [theme]);

  return (
    <div className={`Dashboard fullscreen ${theme} ${plus.className} ${ambience.className}`} style={plus.style}>
      <Background />
      {ambience.layers}
      <Widgets />
      <Overlay />
      <Palette />
      <AutoShuffle />
    </div>
  );
};

export default React.memo(Dashboard);
