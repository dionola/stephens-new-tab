import React, { Suspense, useEffect, useRef, useState } from "react";

const load = () => import(/* webpackChunkName: "palette" */ "./PaletteView");
const PaletteView = React.lazy(load);

const isTyping = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null;
  return (
    !!el &&
    (el.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))
  );
};

/**
 * ⌘K / Ctrl+K (or "/" when not typing) opens the command bar. The view is a
 * separate chunk, preloaded when the browser is idle; anything typed before it
 * mounts is buffered so no keystrokes are lost.
 */
const Palette: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [buffer, setBuffer] = useState("");
  const mounted = useRef(false);

  useEffect(() => {
    const idle =
      (window as any).requestIdleCallback ??
      ((cb: () => void) => window.setTimeout(cb, 1500));
    idle(() => load().catch(() => {}));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === "k"
      ) {
        e.preventDefault();
        setBuffer("");
        setOpen((o) => !o);
      } else if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !isTyping(e) &&
        !mounted.current
      ) {
        e.preventDefault();
        setBuffer("");
        setOpen(true);
      }
    };
    const onOpen = (e: Event) => {
      const prefill = (e as CustomEvent).detail;
      setBuffer(typeof prefill === "string" ? prefill : "");
      setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("plus:palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("plus:palette", onOpen);
    };
  }, []);

  // Buffer typing between opening and the view mounting.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (mounted.current || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.length === 1) {
        e.preventDefault();
        setBuffer((b) => b + e.key);
      } else if (e.key === "Backspace") setBuffer((b) => b.slice(0, -1));
      else if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  if (!open) {
    mounted.current = false;
    return null;
  }
  return (
    <Suspense fallback={null}>
      <Mounted
        onMount={() => {
          mounted.current = true;
        }}
      >
        <PaletteView initial={buffer} onClose={() => setOpen(false)} />
      </Mounted>
    </Suspense>
  );
};

const Mounted: React.FC<React.PropsWithChildren<{ onMount: () => void }>> = ({
  onMount,
  children,
}) => {
  React.useLayoutEffect(() => {
    onMount();
  }, []);
  return <>{children}</>;
};

export default Palette;
