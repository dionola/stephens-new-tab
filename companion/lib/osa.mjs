import { execFile } from "node:child_process";

/**
 * Run a JavaScript for Automation (JXA) script through osascript and parse
 * its JSON output. Scripts must evaluate to a JSON string.
 *
 * @param {string} script
 * @param {{ timeout?: number }} [opts]
 * @returns {Promise<any>}
 */
export function runJxa(script, { timeout = 30000 } = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      "osascript",
      ["-l", "JavaScript", "-e", script],
      { timeout, maxBuffer: 32 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          const message = (stderr || err.message || "").trim();
          return reject(new OsaError(message, classify(message)));
        }
        const out = stdout.trim();
        if (!out) return resolve(null);
        try {
          resolve(JSON.parse(out));
        } catch {
          resolve(out);
        }
      },
    );
  });
}

export class OsaError extends Error {
  /** @param {string} message @param {string} code */
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

/** Map common osascript failures to stable error codes. */
export function classify(message) {
  if (/-1743|Not authori[sz]ed|not allowed/i.test(message)) return "permission_denied";
  if (/-600|isn.t running|not running/i.test(message)) return "not_running";
  if (/-1728|Can.t get|Invalid index/i.test(message)) return "not_found";
  if (/timed? ?out|ETIMEDOUT|SIGTERM/i.test(message)) return "timeout";
  return "script_error";
}

/** Embed a value safely as a JS literal inside a script. */
export const lit = (value) => JSON.stringify(value ?? null);
