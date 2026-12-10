import { Command, fuzzyScore, looksLikeQuestion, looksLikeUrl, parseMinutes, rank, splitVerb, toUrl , musicQuery, matchesWords } from "./commands";

const cmds: Command[] = [
  { id: "remind", title: "Add a reminder", group: "Capture", verbs: ["remind", "todo"], arg: "text" },
  { id: "focus", title: "Start Focus Mode", group: "Focus", verbs: ["focus"], arg: "minutes" },
  { id: "ask", title: "Ask Claude", group: "Claude", verbs: ["ask", "?"], arg: "text" },
  { id: "next", title: "Next background", group: "Background", keywords: "photo skip" },
  { id: "grain", title: "Film grain on", group: "Ambience", keywords: "noise" },
  { id: "settings", title: "Open settings", group: "App" },
];

describe("command bar", () => {
  it("scores prefixes above substrings above subsequences", () => {
    const prefix = fuzzyScore("next", "Next background")!;
    const sub = fuzzyScore("back", "Next background")!;
    const seq = fuzzyScore("nbg", "Next background")!;
    expect(prefix).toBeGreaterThan(sub);
    expect(sub).toBeGreaterThan(seq);
    expect(fuzzyScore("xyz", "Next background")).toBeNull();
  });

  it("splits verbs from their argument", () => {
    expect(splitVerb("remind call mum", ["remind"])).toBe("call mum");
    expect(splitVerb("Remind  Call Mum", ["remind"])).toBe("Call Mum");
    expect(splitVerb("remind", ["remind"])).toBe("");
    expect(splitVerb("reminders", ["remind"])).toBeNull();
    expect(splitVerb("?why is the sky blue", ["?"])).toBe("why is the sky blue");
  });

  it("parses durations", () => {
    expect(parseMinutes("50")).toBe(50);
    expect(parseMinutes("90 min")).toBe(90);
    expect(parseMinutes("1.5h")).toBe(90);
    expect(parseMinutes("0")).toBeNull();
    expect(parseMinutes("on writing")).toBeNull();
  });

  it("puts a verb command with its argument first", () => {
    const [top] = rank("remind buy oat milk", cmds);
    expect(top.command.id).toBe("remind");
    expect(top.arg).toBe("buy oat milk");
  });

  it("only treats focus as a timer when given minutes", () => {
    expect(rank("focus 50", cmds)[0]).toMatchObject({ arg: "50", command: { id: "focus" } });
    expect(rank("focus on writing", cmds).find((m) => m.command.id === "focus")?.arg ?? null).toBeNull();
  });

  it("fuzzy-matches titles and keywords", () => {
    expect(rank("grain", cmds)[0].command.id).toBe("grain");
    expect(rank("skip", cmds)[0].command.id).toBe("next");
    expect(rank("sett", cmds)[0].command.id).toBe("settings");
  });

  it("keeps declared order for an empty query", () => {
    expect(rank("", cmds, 3).map((m) => m.command.id)).toEqual(["remind", "focus", "ask"]);
  });

  it("recognises URLs", () => {
    expect(looksLikeUrl("github.com/dionola")).toBe(true);
    expect(looksLikeUrl("https://letterboxd.com")).toBe(true);
    expect(looksLikeUrl("buy milk")).toBe(false);
    expect(toUrl("github.com")).toBe("https://github.com");
  });

  it("spots questions meant for Claude", () => {
    expect(looksLikeQuestion("pick me a film under 2 hours")).toBe(true);
    expect(looksLikeQuestion("is it going to rain")).toBe(true);
    expect(looksLikeQuestion("ramen?")).toBe(true);
    expect(looksLikeQuestion("best ramen in tokyo")).toBe(false);
    expect(looksLikeQuestion("how")).toBe(false);
  });
});

describe("musicQuery", () => {
  it("routes play/playlist verbs", () => {
    expect(musicQuery("play clairo")).toEqual({ mode: "play", q: "clairo" });
    expect(musicQuery("play ")).toEqual({ mode: "play", q: "" });
    expect(musicQuery("Artist Mitski")).toEqual({ mode: "play", q: "Mitski" });
    expect(musicQuery("playlist chill")).toEqual({ mode: "playlist", q: "chill" });
    expect(musicQuery("playlists")).toEqual({ mode: "playlist", q: "" });
  });
  it("leaves the bare verb and other input alone", () => {
    expect(musicQuery("play")).toBeNull();
    expect(musicQuery("player settings")).toBeNull();
    expect(musicQuery("remind play tennis")).toBeNull();
  });
  it("matches every word", () => {
    expect(matchesWords("late drive", "Late night drives")).toBe(true);
    expect(matchesWords("morning", "Late night drives")).toBe(false);
    expect(matchesWords("", "anything")).toBe(true);
  });
});
