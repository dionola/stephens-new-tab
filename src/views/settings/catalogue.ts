/** How backgrounds and widgets appear in the settings sidebar. */
export type Entry = { name: string; icon: string; group?: string };

export const BACKGROUNDS: Record<string, Entry> = {
  "background/places": { name: "Places", icon: "map" },
  "background/letterboxd": { name: "Watchlist", icon: "film" },
  "background/spotify": { name: "Now playing", icon: "music" },
  "background/discover": { name: "Discover", icon: "compass" },
  "background/unsplash": { name: "Unsplash", icon: "camera" },
  "background/image": { name: "Your photos", icon: "image" },
  "background/gradient": { name: "Gradient", icon: "sunset" },
  "background/colour": { name: "Colour", icon: "droplet" },
  "background/giphy": { name: "GIFs", icon: "zap" },
};

export const WIDGET_GROUPS = ["Time", "From your Mac", "Focus", "Glance", "Advanced"] as const;

export const WIDGETS: Record<string, Entry> = {
  "widget/time": { name: "Clock", icon: "clock", group: "Time" },
  "widget/greeting": { name: "Greeting", icon: "smile", group: "Time" },
  "widget/desktop-clock": { name: "Desktop clock", icon: "watch", group: "Time" },
  "widget/literature-clock": { name: "Literature clock", icon: "book-open", group: "Time" },
  "widget/percent-clock": { name: "Day progress", icon: "percent", group: "Time" },
  "widget/workHours": { name: "Work hours", icon: "briefcase", group: "Time" },
  "widget/world-clocks": { name: "World clocks", icon: "globe", group: "Time" },
  "widget/countdown": { name: "Countdown", icon: "flag", group: "Time" },
  "widget/spotify": { name: "Now playing", icon: "music", group: "From your Mac" },
  "widget/apple-calendar": { name: "Calendar", icon: "calendar", group: "From your Mac" },
  "widget/reminders": { name: "Reminders", icon: "check-square", group: "From your Mac" },
  "widget/apple-notes": { name: "Notes", icon: "file-text", group: "From your Mac" },
  "widget/ask-claude": { name: "Ask Claude", icon: "message-circle", group: "From your Mac" },
  "widget/steps": { name: "Steps", icon: "activity", group: "From your Mac" },
  "widget/daily-focus": { name: "Today's focus", icon: "target", group: "Focus" },
  "widget/focus-mode": { name: "Focus mode", icon: "eye-off", group: "Focus" },
  "widget/pomodoro": { name: "Pomodoro", icon: "clock", group: "Focus" },
  "widget/srs": { name: "Flashcards", icon: "layers", group: "Focus" },
  "widget/todo": { name: "To-dos", icon: "check", group: "Focus" },
  "widget/notes": { name: "Scratchpad", icon: "edit-3", group: "Focus" },
  "widget/habits": { name: "Habits", icon: "repeat", group: "Focus" },
  "widget/breathe": { name: "Breathe", icon: "wind", group: "Focus" },
  "widget/mantra": { name: "Mantra", icon: "sun", group: "Focus" },
  "widget/weather": { name: "Weather", icon: "cloud", group: "Glance" },
  "widget/search": { name: "Search box", icon: "search", group: "Glance" },
  "widget/links": { name: "Links", icon: "link", group: "Glance" },
  "widget/message": { name: "Message", icon: "message-square", group: "Glance" },
  "widget/quote": { name: "Quotes", icon: "feather", group: "Glance" },
  "widget/joke": { name: "Jokes", icon: "smile", group: "Glance" },
  "widget/nba": { name: "NBA scores", icon: "award", group: "Glance" },
  "widget/github": { name: "GitHub activity", icon: "github", group: "Glance" },
  "widget/ipInfo": { name: "IP info", icon: "globe", group: "Glance" },
  "widget/css": { name: "Custom CSS", icon: "code", group: "Advanced" },
  "widget/js": { name: "Custom JS", icon: "terminal", group: "Advanced" },
};

export const entryFor = (key: string, fallbackName: string): Entry =>
  BACKGROUNDS[key] ?? WIDGETS[key] ?? { name: fallbackName, icon: "box", group: "Glance" };

export const POSITION_NAMES: Record<string, string> = {
  topLeft: "Top left",
  topCentre: "Top",
  topRight: "Top right",
  middleLeft: "Left",
  middleCentre: "Centre",
  middleRight: "Right",
  bottomLeft: "Bottom left",
  bottomCentre: "Bottom",
  bottomRight: "Bottom right",
};
