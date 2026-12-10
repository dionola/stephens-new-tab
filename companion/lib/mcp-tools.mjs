/**
 * MCP tool definitions. Each tool maps onto a companion HTTP call, so Claude
 * (Desktop / Code / the new-tab chat) shares the same data and permissions.
 */
const obj = (properties = {}, required = []) => ({ type: "object", properties, required });

export const TOOLS = [
  {
    name: "dashboard_summary",
    description: "Snapshot of the user's new tab: today's focus, now playing on Spotify, open reminders and upcoming calendar events.",
    inputSchema: obj(),
    call: (api) => api("GET", "/summary"),
  },
  {
    name: "now_playing",
    description: "What is currently playing in the Spotify desktop app.",
    inputSchema: obj(),
    call: (api) => api("GET", "/spotify"),
  },
  {
    name: "spotify_control",
    description: "Control Spotify playback.",
    inputSchema: obj({ action: { type: "string", enum: ["play", "pause", "playpause", "next", "previous", "shuffle", "repeat"] } }, ["action"]),
    call: (api, a) => api("POST", `/spotify/${a.action}`, {}),
  },
  {
    name: "list_reminders",
    description: "List incomplete Apple Reminders, optionally filtered to one list.",
    inputSchema: obj({ list: { type: "string", description: "Reminders list name" } }),
    call: async (api, a) => {
      const res = await api("GET", "/reminders");
      return a.list ? { ...res, items: res.items.filter((r) => r.list === a.list) } : res;
    },
  },
  {
    name: "add_reminder",
    description: "Create an Apple Reminder.",
    inputSchema: obj(
      {
        name: { type: "string" },
        list: { type: "string", description: "List name; defaults to the default list" },
        due: { type: "string", description: "ISO 8601 date-time" },
        notes: { type: "string" },
      },
      ["name"],
    ),
    call: (api, a) => api("POST", "/reminders", a),
  },
  {
    name: "complete_reminder",
    description: "Mark an Apple Reminder as completed by id (from list_reminders).",
    inputSchema: obj({ id: { type: "string" } }, ["id"]),
    call: (api, a) => api("POST", "/reminders/complete", { id: a.id }),
  },
  {
    name: "list_notes",
    description: "List recent Apple Notes (title, folder, snippet), optionally searching.",
    inputSchema: obj({ query: { type: "string" }, limit: { type: "number" } }),
    call: (api, a) => {
      const q = new URLSearchParams();
      if (a.query) q.set("query", a.query);
      q.set("limit", String(a.limit || 20));
      return api("GET", `/notes?${q}`);
    },
  },
  {
    name: "read_note",
    description: "Read the full plain-text body of an Apple Note by id.",
    inputSchema: obj({ id: { type: "string" } }, ["id"]),
    call: async (api, a) => {
      const n = await api("GET", `/notes/read?id=${encodeURIComponent(a.id)}`);
      return { id: n.id, title: n.title, folder: n.folder, modified: n.modified, body: n.body };
    },
  },
  {
    name: "create_note",
    description: "Create a new Apple Note.",
    inputSchema: obj({ title: { type: "string" }, body: { type: "string" }, folder: { type: "string" } }, ["title"]),
    call: (api, a) => api("POST", "/notes", a),
  },
  {
    name: "calendar_events",
    description: "Apple Calendar events for today and tomorrow.",
    inputSchema: obj(),
    call: (api) => api("GET", "/calendar"),
  },
  {
    name: "letterboxd_watchlist",
    description: "Films on a Letterboxd watchlist with runtime, rating, genres and synopsis. Use random=true to suggest something to watch.",
    inputSchema: obj(
      {
        user: { type: "string", description: "Letterboxd username (defaults to TABLISS_LETTERBOXD_USER)" },
        random: { type: "boolean" },
        maxRuntime: { type: "number", description: "Only films at most this many minutes long" },
        limit: { type: "number" },
      },
    ),
    call: async (api, a) => {
      const user = a.user || process.env.TABLISS_LETTERBOXD_USER;
      if (!user) throw new Error("No Letterboxd username given");
      const res = await api("GET", `/letterboxd/${encodeURIComponent(user)}`);
      let films = res.films.map(({ backdropSmall, fetchedAt, ...f }) => f);
      if (a.maxRuntime) films = films.filter((f) => f.runtime && f.runtime <= a.maxRuntime);
      if (a.random) films = films.sort(() => Math.random() - 0.5);
      return { user, total: res.films.length, films: films.slice(0, a.limit || (a.random ? 3 : 50)) };
    },
  },
  {
    name: "garmin_steps",
    description: "Daily step counts for the last 7 days from Garmin Connect, with today's total, goal and streak.",
    inputSchema: obj(),
    call: (api) => api("GET", "/garmin/steps"),
  },
  {
    name: "get_focus",
    description: "Get today's focus/goal and focus-mode state shown on the new tab.",
    inputSchema: obj(),
    call: (api) => api("GET", "/state"),
  },
  {
    name: "set_focus",
    description: "Set (or clear with empty text) today's main focus shown on the user's new tab.",
    inputSchema: obj({ text: { type: "string" }, done: { type: "boolean" } }, ["text"]),
    call: (api, a) =>
      api("PATCH", "/state", {
        focus: a.text ? { text: a.text, done: !!a.done, date: new Date().toLocaleDateString("en-CA") } : null,
      }),
  },
  {
    name: "set_focus_mode",
    description: "Start or stop Focus Mode on the new tab (minimal dashboard + optional site blocker).",
    inputSchema: obj({ active: { type: "boolean" }, minutes: { type: "number", description: "Duration, default 25" } }, ["active"]),
    call: (api, a) =>
      api("PATCH", "/state", {
        focusMode: a.active
          ? { active: true, endsAt: Date.now() + (a.minutes || 25) * 60_000 }
          : { active: false, endsAt: null },
      }),
  },
  {
    name: "set_newtab_message",
    description: "Pin a short message to the user's new tab (shown by the Claude widget). Empty text clears it.",
    inputSchema: obj({ text: { type: "string" } }, ["text"]),
    call: (api, a) => api("PATCH", "/state", { message: a.text ? { text: a.text } : null }),
  },
];
