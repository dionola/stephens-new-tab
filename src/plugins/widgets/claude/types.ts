export type Message = { role: "user" | "assistant"; text: string; tools?: string[]; error?: boolean };

export type Data = {
  includeContext: boolean;
  placeholder: string;
  model: string; // "" = default
  showPinned: boolean;
};

export const defaultData: Data = {
  includeContext: true,
  placeholder: "Ask Claude anything…",
  model: "",
  showPinned: true,
};

export type Cache = { sessionId: string | null; messages: Message[] };

const TOOL_LABELS: Record<string, string> = {
  dashboard_summary: "Looking at your dashboard",
  now_playing: "Checking Spotify",
  spotify_control: "Controlling Spotify",
  list_reminders: "Checking Reminders",
  add_reminder: "Adding a reminder",
  complete_reminder: "Completing a reminder",
  list_notes: "Searching Notes",
  read_note: "Reading a note",
  create_note: "Creating a note",
  calendar_events: "Checking Calendar",
  letterboxd_watchlist: "Browsing your watchlist",
  get_focus: "Checking your focus",
  set_focus: "Setting today's focus",
  set_focus_mode: "Updating Focus Mode",
  set_newtab_message: "Pinning a message",
};

export function toolLabel(name: string): string {
  const short = name.replace(/^mcp__(diurne|tabliss)__/, "");
  return TOOL_LABELS[short] ?? short.replace(/_/g, " ");
}
