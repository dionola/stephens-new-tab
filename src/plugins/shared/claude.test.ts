import { createLineParser, parseInline, parseMarkdown } from "./claude";

describe("claude stream helpers", () => {
  it("splits NDJSON across arbitrary chunk boundaries", () => {
    const lines: string[] = [];
    const p = createLineParser((l) => lines.push(l));
    p.push('{"a":1}\n{"b"');
    p.push(':2}\n\n{"c":');
    p.push("3}");
    expect(lines).toEqual(['{"a":1}', '{"b":2}']);
    p.flush();
    expect(lines).toEqual(['{"a":1}', '{"b":2}', '{"c":3}']);
  });

  it("parses inline markdown into safe parts", () => {
    expect(parseInline("a **b** `c` *d* e")).toEqual([
      { text: "a " },
      { text: "b", bold: true },
      { text: " " },
      { text: "c", code: true },
      { text: " " },
      { text: "d", italic: true },
      { text: " e" },
    ]);
    expect(parseInline("<img src=x onerror=alert(1)>")).toEqual([{ text: "<img src=x onerror=alert(1)>" }]);
  });

  it("parses headings, list items and paragraphs", () => {
    expect(parseMarkdown("# Today\n\n- one\n2. two\nplain").map((b) => b.type)).toEqual(["h", "li", "li", "p"]);
  });
});
