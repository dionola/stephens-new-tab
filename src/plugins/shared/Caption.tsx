import React, { FC, ReactNode } from "react";
import "./Caption.sass";

type Props = {
  /** Small spaced-out label above the title. */
  kicker: ReactNode;
  /** Optional right-hand part of the kicker (a count, a source). */
  aside?: ReactNode;
  title: ReactNode;
  /** Small text after the title, like a film's year. */
  suffix?: ReactNode;
  /** A line under the title. */
  sub?: ReactNode;
  /** 0–1: a hairline progress bar under the text. */
  progress?: number;
  /** Faint controls that brighten on hover and hide when idle. */
  controls?: ReactNode;
  /** Changing this replays the fade-in (e.g. a track id). */
  fadeKey?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  href?: string;
};

/**
 * The editorial caption used by the Letterboxd background — a spaced-out
 * kicker, a large serif title and quiet details — shared by widgets so songs,
 * events, weather and photos can all sit in a corner the same way.
 */
export const Caption: FC<Props> = ({ kicker, aside, title, suffix, sub, progress, controls, fadeKey, size = "md", className = "", href }) => {
  const titleEl = (
    <>
      {title}
      {suffix != null && <span className="plus-caption-suffix">{suffix}</span>}
    </>
  );
  return (
    <div className={`plus-caption size-${size} ${className}`} key={fadeKey}>
      <div className="plus-caption-kicker">
        <span>{kicker}</span>
        {aside != null && <span className="plus-caption-aside">{aside}</span>}
      </div>
      {href ? (
        <a className="plus-caption-title" href={href} rel="noopener noreferrer">
          {titleEl}
        </a>
      ) : (
        <div className="plus-caption-title">{titleEl}</div>
      )}
      {sub != null && <div className="plus-caption-sub">{sub}</div>}
      {progress != null && (
        <div className="plus-caption-progress" aria-hidden>
          <div style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%` }} />
        </div>
      )}
      {controls && <div className="plus-caption-controls">{controls}</div>}
    </div>
  );
};
