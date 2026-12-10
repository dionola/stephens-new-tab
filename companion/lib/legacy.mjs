// One-time moves from the app's earlier name, so existing setups keep working.
// Imported first by index.mjs and mcp.mjs.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

for (const [key, value] of Object.entries(process.env)) {
  if (key.startsWith("TABLISS_")) {
    const next = `DIURNE_${key.slice("TABLISS_".length)}`;
    if (process.env[next] === undefined) process.env[next] = value;
  }
}

/** Move ~/.tabliss-companion to ~/.diurne (tokens, caches, venv, settings). */
export function migrateDataDir(home = os.homedir()) {
  const from = path.join(home, ".tabliss-companion");
  const to = path.join(home, ".diurne");
  try {
    if (fs.existsSync(from) && !fs.existsSync(to)) fs.renameSync(from, to);
  } catch {}
}

if (!process.env.DIURNE_DATA_DIR) migrateDataDir();
