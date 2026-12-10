import React, { useEffect, useState } from "react";
import { db } from "../db/state";
import { useValue } from "../lib/db/react";
import { Theme, defaultTheme, dominantAccent, fontStack } from "./theme";
import "../fonts/fonts.sass";
import "./themes.sass";

/** Find the current background image URL rendered by the background plugin. */
function currentBackgroundUrl(): string | null {
  const els = document.querySelectorAll<HTMLElement>(".Background [style*='background-image'], .Background img");
  for (const el of Array.from(els)) {
    if (el instanceof HTMLImageElement && el.src && el.naturalWidth > 0) return el.src;
    const m = /url\("?([^")]+)"?\)/.exec(el.style.backgroundImage);
    if (m) return m[1];
  }
  return null;
}

function sampleAccent(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 48;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0, 48, 48);
        resolve(dominantAccent(ctx.getImageData(0, 0, 48, 48).data));
      } catch {
        resolve(null); // tainted canvas (no CORS)
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** Applies the global theme as CSS variables/classes on the dashboard. */
export const useTheme = (): { className: string; style: React.CSSProperties } => {
  const stored = useValue(db, "data/plus-theme") as Partial<Theme> | undefined;
  const theme = { ...defaultTheme, ...stored };
  const [matched, setMatched] = useState<string | null>(null);

  useEffect(() => {
    if (!theme.photoMatch) return setMatched(null);
    let last: string | null = null;
    let alive = true;
    const check = () => {
      const url = currentBackgroundUrl();
      if (url && url !== last) {
        last = url;
        sampleAccent(url).then((c) => alive && c && setMatched(c));
      }
    };
    check();
    const obs = new MutationObserver(check);
    const bg = document.querySelector(".Background");
    if (bg) obs.observe(bg, { subtree: true, attributes: true, attributeFilter: ["style", "src"], childList: true });
    return () => {
      alive = false;
      obs.disconnect();
    };
  }, [theme.photoMatch]);

  return {
    className: `plus-theme-${theme.cardStyle} plus-corners-${theme.corners} ${theme.textShadow ? "plus-shadowed" : ""}`,
    style: {
      ["--plus-accent" as any]: (theme.photoMatch && matched) || theme.accent,
      ["--plus-font" as any]: fontStack(theme.font),
    },
  };
};
