#!/usr/bin/env node
/**
 * MCP (stdio) server for Diurne Tab. Proxies tools to the companion server.
 *
 *   claude mcp add diurne -s user -- node /path/to/companion/mcp.mjs
 */
import "./lib/legacy.mjs";
import fs from "node:fs";
import readline from "node:readline";
import { pathToFileURL } from "node:url";
import { TOOLS } from "./lib/mcp-tools.mjs";

const BASE = process.env.DIURNE_COMPANION_URL || "http://127.0.0.1:4747";
const PROTOCOL = "2025-06-18";

export async function api(method, path, body) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { "Content-Type": "application/json", "X-Diurne": "1" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(`Diurne Companion is not running at ${BASE}. Start it with: node companion/index.mjs`);
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Companion error ${res.status}`);
  return json;
}

export async function handle(msg, apiImpl = api) {
  const { id, method, params } = msg;
  const reply = (result) => ({ jsonrpc: "2.0", id, result });
  switch (method) {
    case "initialize":
      return reply({
        protocolVersion: params?.protocolVersion || PROTOCOL,
        capabilities: { tools: {} },
        serverInfo: { name: "diurne", version: "1.0.0" },
        instructions:
          "Tools for the user's Diurne Tab (their browser new tab): Apple Reminders, Apple Notes, Calendar, Spotify, Letterboxd watchlist, daily focus and focus mode.",
      });
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: TOOLS.map(({ call, ...t }) => t) });
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === params?.name);
      if (!tool) return { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown tool ${params?.name}` } };
      try {
        const result = await tool.call(apiImpl, params.arguments || {});
        return reply({ content: [{ type: "text", text: JSON.stringify(result, null, 2) }] });
      } catch (e) {
        return reply({ content: [{ type: "text", text: e.message }], isError: true });
      }
    }
    default:
      if (id === undefined) return null; // notification
      return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const rl = readline.createInterface({ input: process.stdin });
  rl.on("line", async (line) => {
    if (!line.trim()) return;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      return;
    }
    const out = await handle(msg);
    if (out) process.stdout.write(JSON.stringify(out) + "\n");
  });
}
