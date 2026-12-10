import { N5_DECK, counts, emptyProgress, newState, nextCard, parseDeck, previewLabel, review, schedule } from "./logic";

const NOW = Date.UTC(2026, 11, 10, 12);
const DAY = 86_400_000;

describe("SM-2 scheduling", () => {
  it("moves a new card through learning steps", () => {
    const s0 = newState(NOW);
    expect(schedule(s0, "again", NOW).d - NOW).toBe(60_000);
    expect(schedule(s0, "hard", NOW).d - NOW).toBe(6 * 60_000);
    const g1 = schedule(s0, "good", NOW);
    expect(g1.i).toBe(1);
    const g2 = schedule(g1, "good", NOW);
    expect(g2.i).toBe(3);
    const g3 = schedule(g2, "good", NOW);
    expect(g3.i).toBe(Math.round(3 * 2.5));
    expect(schedule(s0, "easy", NOW).i).toBe(4);
  });

  it("penalises ease on lapses but never below 1.3", () => {
    let s = { ...newState(NOW), i: 10, r: 4 };
    for (let k = 0; k < 20; k++) s = schedule({ ...s, i: 10 }, "again", NOW);
    expect(s.e).toBe(1.3);
    expect(s.l).toBe(20);
    expect(s.i).toBe(0);
  });

  it("labels the next interval", () => {
    const s0 = newState(NOW);
    expect(previewLabel(s0, "again", NOW)).toBe("1m");
    expect(previewLabel(s0, "good", NOW)).toBe("1d");
    expect(previewLabel({ ...s0, i: 100, r: 5 }, "good", NOW)).toBe("8mo");
  });
});

describe("review queue", () => {
  const today = "2026-12-10";
  it("respects the new-card limit and then shows due cards first", () => {
    let p = emptyProgress(today);
    for (let k = 0; k < 2; k++) {
      const n = nextCard(N5_DECK, p, NOW, today, 2)!;
      expect(n.isNew).toBe(true);
      p = review(p, n.card, "good", NOW, today, true);
    }
    expect(nextCard(N5_DECK, p, NOW, today, 2)).toBeNull();
    const later = NOW + 2 * DAY;
    const due = nextCard(N5_DECK, p, later, "2026-12-12", 0)!;
    expect(due.isNew).toBe(false);
    expect(counts(N5_DECK, p, later, "2026-12-12", 0).due).toBe(2);
  });

  it("resets the new-card counter on a new day", () => {
    const p = { ...emptyProgress("2026-12-09"), introduced: { date: "2026-12-09", count: 99 } };
    expect(nextCard(N5_DECK, p, NOW, today, 5)?.isNew).toBe(true);
  });
});

describe("deck import", () => {
  it("parses CSV with quotes, TSV and comments", () => {
    const csv = parseDeck('# header\n食べる, to eat, たべる\n"hello, world","a, b"\nbad line', "csv");
    expect(csv.cards.map((c) => [c.front, c.back])).toEqual([["食べる", "to eat"], ["hello, world", "a, b"]]);
    expect(csv.cards[0].reading).toBe("たべる");
    const tsv = parseDeck("犬\tdog\n猫\tcat, kitty", "tsv");
    expect(tsv.cards.map((c) => c.back)).toEqual(["dog", "cat, kitty"]);
  });

  it("ships a complete N5 deck with unique ids", () => {
    expect(N5_DECK.cards.length).toBeGreaterThan(100);
    expect(new Set(N5_DECK.cards.map((c) => c.id)).size).toBe(N5_DECK.cards.length);
  });
});
