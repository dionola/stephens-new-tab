import { DB } from "../../../lib";
import { db } from "../../../db/state";
import { Data, currentFocus } from "./logic";

/** Find today's focus text from any Daily Focus widget on the dashboard. */
export const selectTodayFocus = (today: string): string | null => {
  for (const [, w] of DB.prefix(db, "widget/")) {
    const widget = w as { id: string; key: string } | null;
    if (widget?.key === "widget/daily-focus") {
      const data = DB.get(db, `data/${widget.id}`) as Data | undefined;
      const focus = data && currentFocus(data, today);
      if (focus) return focus.text;
    }
  }
  return null;
};
