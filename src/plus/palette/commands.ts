/**
 * Command bar matching: fuzzy titles plus "verb argument" commands such as
 * `remind call mum`, `focus 50`, `ask …`. Pure — no DOM, no network.
 */
export type ArgKind = "text" | "minutes";

export type Command = {
  id: string;
  title: string;
  group: string;
  icon?: string;
  /** Extra words to match on. */
  keywords?: string;
  /** Verbs that take the rest of the input as an argument, e.g. ["remind"]. */
  verbs?: string[];
  arg?: ArgKind;
  /** Shown under the title when an argument is being typed. */
  argHint?: string;
  /** Needs the companion server running. */
  companion?: boolean;
};

export type Match = { command: Command; arg: string | null; score: number };

/**
 * Subsequence fuzzy score: higher is better, null if not all characters appear
 * in order. Rewards word-start and consecutive matches.
 */
export function fuzzyScore(query: string, text: string): number | null {
  const q = query.toLowerCase().trim();
  const t = text.toLowerCase();
  if (!q) return 0;
  if (t.startsWith(q)) return 1000 - t.length;
  const idx = t.indexOf(q);
  if (idx >= 0) return 800 - idx - t.length / 10 + (/\W/.test(t[idx - 1] ?? " ") ? 100 : 0);
  let score = 0;
  let ti = 0;
  let prev = -2;
  for (const ch of q) {
    if (ch === " ") continue;
    const found = t.indexOf(ch, ti);
    if (found < 0) return null;
    score += found === prev + 1 ? 12 : 2;
    if (found === 0 || /\W/.test(t[found - 1])) score += 8;
    prev = found;
    ti = found + 1;
  }
  return score - t.length / 20;
}

/** Split "remind buy milk" into verb + argument when the verb matches. */
export function splitVerb(input: string, verbs: string[]): string | null {
  const s = input.trimStart();
  const lower = s.toLowerCase();
  for (const v of verbs) {
    if (v.length === 1 && lower.startsWith(v)) {
      const rest = s.slice(1).trim();
      return rest || null;
    }
    if (lower === v) return "";
    if (lower.startsWith(v + " ")) return s.slice(v.length + 1).trim();
  }
  return null;
}

/** Parse "50", "50m", "1h", "90 min" into minutes (1–600). */
export function parseMinutes(arg: string): number | null {
  const m = /^(\d+(?:\.\d+)?)\s*(h|hr|hrs|hours?|m|min|mins|minutes?)?$/i.exec(arg.trim());
  if (!m) return null;
  const n = parseFloat(m[1]) * (m[2] && m[2][0].toLowerCase() === "h" ? 60 : 1);
  const mins = Math.round(n);
  return mins >= 1 && mins <= 600 ? mins : null;
}

export const looksLikeUrl = (s: string) => /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i.test(s.trim()) && !/\s/.test(s.trim());

export const toUrl = (s: string) => (/^https?:\/\//i.test(s.trim()) ? s.trim() : `https://${s.trim()}`);

/** Rank commands for the input. Verb commands with an argument float to the top. */
export function rank(input: string, commands: Command[], limit = 8): Match[] {
  const q = input.trim();
  const out: Match[] = [];
  for (const command of commands) {
    if (command.verbs && command.arg) {
      const arg = splitVerb(input, command.verbs);
      if (arg !== null) {
        const ok = command.arg === "minutes" ? arg === "" || parseMinutes(arg) !== null : true;
        if (ok) {
          out.push({ command, arg, score: 2000 + (arg ? 100 : 0) });
          continue;
        }
      }
    }
    if (!q) {
      out.push({ command, arg: null, score: 0 });
      continue;
    }
    const s = Math.max(fuzzyScore(q, command.title) ?? -Infinity, (fuzzyScore(q, command.keywords ?? "") ?? -Infinity) - 50);
    if (s > -Infinity) out.push({ command, arg: null, score: s });
  }
  // Stable sort keeps the declared order for ties (e.g. empty input).
  return out
    .map((m, i) => ({ m, i }))
    .sort((a, b) => b.m.score - a.m.score || a.i - b.i)
    .slice(0, limit)
    .map(({ m }) => m);
}

const QUESTION_START =
  /^(who|what|what's|whats|when|where|why|how|which|pick|suggest|recommend|summari[sz]e|tell|give|can|could|should|would|is|are|do|does|did|explain|help|find me|plan)\b/i;

/** Natural-language questions go to Claude before a web search. */
export const looksLikeQuestion = (s: string) => s.trim().endsWith("?") || (QUESTION_START.test(s.trim()) && s.trim().includes(" "));

/** "play clairo" → music search; "playlist chill" / "playlists" → playlists. */
export function musicQuery(
  input: string,
): { mode: "play" | "playlist"; q: string } | null {
  const m = /^\s*(play|song|songs|artist|music|spotify|playlists?)(\s+(.*))?$/i.exec(input);
  if (!m) return null;
  const verb = m[1].toLowerCase();
  if (verb.startsWith("playlist")) return { mode: "playlist", q: (m[3] ?? "").trim() };
  // A bare verb keeps the normal commands (e.g. "play" → Play / pause); a space opts in.
  if (m[2] === undefined) return null;
  return { mode: "play", q: (m[3] ?? "").trim() };
}

/** Case-insensitive "every word appears" filter, for playlist names. */
export const matchesWords = (q: string, text: string) =>
  q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => text.toLowerCase().includes(w));
