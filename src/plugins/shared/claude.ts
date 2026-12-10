import { CompanionError, companionUrl } from "./companion";

export type ClaudeEvent =
  | { type: "session"; sessionId: string }
  | { type: "text"; text: string }
  | { type: "tool"; name: string }
  | { type: "error"; message: string }
  | { type: "done"; sessionId?: string | null; costUsd?: number | null };

/** Parse an NDJSON chunk stream, carrying partial lines between chunks. */
export function createLineParser(onLine: (line: string) => void) {
  let buf = "";
  return {
    push(chunk: string) {
      buf += chunk;
      let nl: number;
      while ((nl = buf.indexOf("\n")) !== -1) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (line) onLine(line);
      }
    },
    flush() {
      if (buf.trim()) onLine(buf.trim());
      buf = "";
    },
  };
}

/** Stream a Claude reply through the companion (which runs the local `claude` CLI). */
export async function streamClaude(
  body: { prompt: string; sessionId?: string | null; includeContext?: boolean; model?: string },
  onEvent: (e: ClaudeEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(companionUrl() + "/claude/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Tabliss": "1" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") return;
    throw new CompanionError("Companion server isn't running", "offline");
  }
  if (!res.ok || !res.body) {
    const json = await res.json().catch(() => ({}));
    throw new CompanionError(json.error || `Error ${res.status}`, json.code || "error", res.status);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const parser = createLineParser((line) => {
    try {
      onEvent(JSON.parse(line));
    } catch {}
  });
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parser.push(decoder.decode(value, { stream: true }));
  }
  parser.flush();
}

/**
 * Tiny, safe Markdown → React-free HTML-escaped segments renderer is overkill;
 * we render a minimal subset (bold, italic, code, lists, paragraphs) as text nodes.
 */
export type MdBlock = { type: "p" | "li" | "h"; parts: MdInline[] };
export type MdInline = { text: string; bold?: boolean; italic?: boolean; code?: boolean };

export function parseInline(s: string): MdInline[] {
  const out: MdInline[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ text: s.slice(last, m.index) });
    const t = m[0];
    if (t.startsWith("**")) out.push({ text: t.slice(2, -2), bold: true });
    else if (t.startsWith("`")) out.push({ text: t.slice(1, -1), code: true });
    else out.push({ text: t.slice(1, -1), italic: true });
    last = m.index + t.length;
  }
  if (last < s.length) out.push({ text: s.slice(last) });
  return out;
}

export function parseMarkdown(md: string): MdBlock[] {
  const blocks: MdBlock[] = [];
  for (const raw of md.split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    const li = /^\s*(?:[-*•]|\d+\.)\s+(.*)$/.exec(line);
    const h = /^#{1,6}\s+(.*)$/.exec(line);
    if (li) blocks.push({ type: "li", parts: parseInline(li[1]) });
    else if (h) blocks.push({ type: "h", parts: parseInline(h[1]) });
    else blocks.push({ type: "p", parts: parseInline(line) });
  }
  return blocks;
}
