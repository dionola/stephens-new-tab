import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const SYSTEM_PROMPT = `You are the assistant living in the user's browser new tab page (Tabliss Plus).
Keep answers short and skimmable: a few sentences or a tight list. Use plain Markdown.
You have "tabliss" MCP tools for the user's Apple Reminders, Apple Notes, Spotify, Calendar,
Letterboxd watchlist, and today's focus. Use them when the question is about those things.
Only change data (add/complete reminders, create notes, control Spotify, set focus) when the user asks.`;

/**
 * Build CLI arguments for a one-shot streamed Claude Code run.
 */
export function buildArgs({ prompt, sessionId, mcpConfigPath, model, context }) {
  const args = [
    "-p",
    prompt,
    "--output-format",
    "stream-json",
    "--verbose",
    "--include-partial-messages",
    "--append-system-prompt",
    context ? `${SYSTEM_PROMPT}\n\nCurrent dashboard context:\n${context}` : SYSTEM_PROMPT,
    "--tools",
    "",
  ];
  if (mcpConfigPath) {
    args.push("--mcp-config", mcpConfigPath, "--strict-mcp-config", "--allowedTools", "mcp__tabliss");
  }
  if (model) args.push("--model", model);
  if (sessionId) args.push("--resume", sessionId);
  return args;
}

/**
 * Turn Claude Code stream-json lines into simple UI events.
 * Returns an array of {type:'text',text} | {type:'tool',name} | {type:'done',sessionId,cost} | {type:'error',message}.
 */
export function parseStreamLine(line) {
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    return [];
  }
  const out = [];
  if (msg.type === "stream_event") {
    const ev = msg.event;
    if (ev?.type === "content_block_delta" && ev.delta?.type === "text_delta") {
      out.push({ type: "text", text: ev.delta.text });
    }
    if (ev?.type === "content_block_start" && ev.content_block?.type === "tool_use") {
      out.push({ type: "tool", name: ev.content_block.name });
    }
  } else if (msg.type === "system" && msg.subtype === "init") {
    out.push({ type: "session", sessionId: msg.session_id });
  } else if (msg.type === "result") {
    if (msg.is_error) out.push({ type: "error", message: msg.result || "Claude returned an error" });
    out.push({ type: "done", sessionId: msg.session_id, costUsd: msg.total_cost_usd ?? null });
  }
  return out;
}

export function findClaude() {
  const candidates = [
    process.env.CLAUDE_BIN,
    path.join(process.env.HOME || "", ".local/bin/claude"),
    "/opt/homebrew/bin/claude",
    "/usr/local/bin/claude",
  ].filter(Boolean);
  return candidates.find((c) => fs.existsSync(c)) || "claude";
}

/**
 * Create the Claude bridge. `chat` returns an async iterator of UI events.
 */
export function createClaude({ workDir, port, spawnImpl = spawn, bin = findClaude() }) {
  fs.mkdirSync(workDir, { recursive: true });
  const mcpConfigPath = path.join(workDir, "mcp.json");
  fs.writeFileSync(
    mcpConfigPath,
    JSON.stringify({
      mcpServers: {
        tabliss: {
          command: process.execPath,
          args: [path.join(here, "..", "mcp.mjs")],
          env: {
            TABLISS_COMPANION_URL: `http://127.0.0.1:${port}`,
            ...(process.env.TABLISS_LETTERBOXD_USER ? { TABLISS_LETTERBOXD_USER: process.env.TABLISS_LETTERBOXD_USER } : {}),
          },
        },
      },
    }),
  );

  return {
    async *chat({ prompt, sessionId, model, context, signal }) {
      if (!prompt || typeof prompt !== "string") throw new Error("prompt is required");
      const child = spawnImpl(bin, buildArgs({ prompt, sessionId, mcpConfigPath, model, context }), {
        cwd: workDir,
        env: { ...process.env, CLAUDE_CODE_ENTRYPOINT: "tabliss-plus" },
        stdio: ["ignore", "pipe", "pipe"],
      });
      signal?.addEventListener("abort", () => child.kill("SIGTERM"));
      let stderr = "";
      child.stderr.on("data", (d) => (stderr += d));
      const exited = new Promise((resolve) => child.on("close", resolve));
      let buf = "";
      let done = false;
      for await (const chunk of child.stdout) {
        buf += chunk;
        let nl;
        while ((nl = buf.indexOf("\n")) !== -1) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          for (const ev of parseStreamLine(line)) {
            if (ev.type === "done") done = true;
            yield ev;
          }
        }
      }
      const code = await exited;
      if (!done) {
        yield { type: "error", message: stderr.trim().split("\n").slice(-3).join("\n") || `claude exited with ${code}` };
        yield { type: "done", sessionId: sessionId || null };
      }
    },
  };
}
