import { N5_KANJI } from "../../shared/decks/n5kanji";

export type Grade = "again" | "hard" | "good" | "easy";

/** Compact per-card review state (kept small: it lives in synced storage). */
export type CardState = {
  e: number; // ease factor
  i: number; // interval in days (0 = learning)
  r: number; // successful reps in a row
  d: number; // due timestamp (ms)
  l: number; // lapses
};

export type Card = { id: string; front: string; back: string; reading?: string; extra?: string };

export type Deck = { id: string; name: string; cards: Card[] };

const MIN = 60_000;
const DAY = 86_400_000;

export const newState = (now: number): CardState => ({ e: 2.5, i: 0, r: 0, d: now, l: 0 });

/**
 * SM-2 with short learning steps:
 * - again: back to learning, due in 1 minute, ease −0.2
 * - hard: ×1.2 interval (learning: 6 minutes), ease −0.15
 * - good: learning → 1 day → 3 days, then × ease
 * - easy: graduates immediately (4 days), then × ease × 1.3, ease +0.15
 */
export function schedule(s: CardState, grade: Grade, now: number): CardState {
  const e = Math.max(1.3, s.e + ({ again: -0.2, hard: -0.15, good: 0, easy: 0.15 } as const)[grade]);
  if (grade === "again") return { e, i: 0, r: 0, d: now + MIN, l: s.l + (s.i > 0 ? 1 : 0) };
  if (s.i === 0) {
    if (grade === "hard") return { ...s, e, d: now + 6 * MIN };
    if (grade === "good") return { e, i: 1, r: s.r + 1, d: now + DAY, l: s.l };
    return { e, i: 4, r: s.r + 1, d: now + 4 * DAY, l: s.l };
  }
  let i: number;
  if (grade === "hard") i = Math.max(s.i + 1, Math.round(s.i * 1.2));
  else if (grade === "good") i = s.r === 1 ? 3 : Math.max(s.i + 1, Math.round(s.i * e));
  else i = Math.max(s.i + 2, Math.round(s.i * e * 1.3));
  return { e, i, r: s.r + 1, d: now + i * DAY, l: s.l };
}

/** Human label for when a grade would schedule the card next ("1m", "6m", "1d", "3d", "2mo"). */
export function previewLabel(s: CardState, grade: Grade, now: number): string {
  const ms = schedule(s, grade, now).d - now;
  if (ms < 60 * MIN) return `${Math.max(1, Math.round(ms / MIN))}m`;
  if (ms < DAY) return `${Math.round(ms / (60 * MIN))}h`;
  const days = Math.round(ms / DAY);
  if (days < 30) return `${days}d`;
  if (days < 365) return `${Math.round(days / 30)}mo`;
  return `${(days / 365).toFixed(1)}y`;
}

export type Progress = {
  states: Record<string, CardState>;
  /** new cards introduced per day: { "2026-12-10": 4 } (only today's kept) */
  introduced: { date: string; count: number };
  reviewedToday: { date: string; count: number };
};

export const emptyProgress = (today: string): Progress => ({
  states: {},
  introduced: { date: today, count: 0 },
  reviewedToday: { date: today, count: 0 },
});

/** Pick the next card: due reviews first (most overdue), then new cards within the daily limit. */
export function nextCard(deck: Deck, p: Progress, now: number, today: string, newPerDay: number): { card: Card; isNew: boolean } | null {
  let best: Card | null = null;
  let bestDue = Infinity;
  for (const c of deck.cards) {
    const s = p.states[c.id];
    if (s && s.d <= now && s.d < bestDue) {
      best = c;
      bestDue = s.d;
    }
  }
  if (best) return { card: best, isNew: false };
  const introduced = p.introduced.date === today ? p.introduced.count : 0;
  if (introduced >= newPerDay) return null;
  const fresh = deck.cards.find((c) => !p.states[c.id]);
  return fresh ? { card: fresh, isNew: true } : null;
}

export function counts(deck: Deck, p: Progress, now: number, today: string, newPerDay: number) {
  let due = 0;
  let learning = 0;
  let unseen = 0;
  let nextDue = Infinity;
  for (const c of deck.cards) {
    const s = p.states[c.id];
    if (!s) unseen++;
    else if (s.d <= now) s.i === 0 ? learning++ : due++;
    else nextDue = Math.min(nextDue, s.d);
  }
  const introduced = p.introduced.date === today ? p.introduced.count : 0;
  return { due, learning, new: Math.min(unseen, Math.max(0, newPerDay - introduced)), unseen, nextDue: isFinite(nextDue) ? nextDue : null };
}

export function review(p: Progress, card: Card, grade: Grade, now: number, today: string, isNew: boolean): Progress {
  const prev = p.states[card.id] ?? newState(now);
  const introduced = p.introduced.date === today ? p.introduced.count : 0;
  const reviewed = p.reviewedToday.date === today ? p.reviewedToday.count : 0;
  return {
    states: { ...p.states, [card.id]: schedule(prev, grade, now) },
    introduced: { date: today, count: introduced + (isNew ? 1 : 0) },
    reviewedToday: { date: today, count: reviewed + 1 },
  };
}

/** Parse CSV/TSV text: front, back[, reading[, extra]] per line. Lines starting with # are ignored. */
export function parseDeck(text: string, name: string): Deck {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  const sep = lines.some((l) => l.includes("\t")) ? "\t" : lines.some((l) => l.includes(";")) && !lines.some((l) => l.includes(",")) ? ";" : ",";
  const cards = lines
    .map((l) => splitLine(l, sep))
    .filter((cols) => cols.length >= 2 && cols[0] && cols[1])
    .map(([front, back, reading, extra], idx) => ({ id: `${hash(front)}-${idx}`, front, back, reading: reading || undefined, extra: extra || undefined }));
  return { id: `custom-${hash(name + text.length)}`, name, cards };
}

function splitLine(line: string, sep: string): string[] {
  if (sep !== ",") return line.split(sep).map((s) => s.trim());
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (q && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else q = !q;
    } else if (ch === "," && !q) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

export const N5_DECK: Deck = {
  id: "n5-kanji",
  name: "JLPT N5 Kanji",
  cards: N5_KANJI.map((k) => ({
    id: `n5-${k.k}`,
    front: k.k,
    back: k.m,
    reading: `${k.on} · ${k.kun}`,
    extra: `${k.ex}（${k.exr}）— ${k.exm}`,
  })),
};
