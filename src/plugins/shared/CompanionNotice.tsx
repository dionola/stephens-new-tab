import React from "react";
import { Icon } from "../../views/shared";
import { CompanionError } from "./companion";

const HINTS: Record<string, React.ReactNode> = {
  offline: (
    <>
      Start the companion: <code>npm run companion</code>
    </>
  ),
  permission_denied: (
    <>Allow access in System Settings → Privacy &amp; Security → Automation.</>
  ),
  not_running: <>The app isn't running.</>,
  unavailable: <>This service isn't available right now.</>,
};

export const CompanionNotice: React.FC<{ error: CompanionError; what?: string }> = ({
  error,
  what,
}) => (
  <div className="plus-error" role="status">
    <Icon name={error.code === "offline" ? "wifi-off" : "alert-circle"} />
    <div>
      <div>{error.code === "offline" ? `Can't reach ${what ?? "the companion"}` : error.message}</div>
      {HINTS[error.code] && <div className="plus-muted">{HINTS[error.code]}</div>}
    </div>
  </div>
);
