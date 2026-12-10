// Which network the Mac is on, as an opaque id: a hash of macOS's own network
// signature (router address and hardware address). Used to tell home from
// elsewhere; needs no location or local-network permission.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";

const scutil = (command) =>
  new Promise((resolve) => {
    const child = execFile("/usr/sbin/scutil", [], { timeout: 2000 }, (err, out) => resolve(err ? "" : String(out)));
    child.stdin?.end(`${command}\n`);
  });

export const parseService = (text) => text.match(/PrimaryService : (\S+)/)?.[1] ?? null;
export const parseSignature = (text) => text.match(/NetworkSignature : (.+)/)?.[1].trim() ?? null;

export function createNetwork({ show = scutil } = {}) {
  return {
    async id() {
      const service = parseService(await show("show State:/Network/Global/IPv4"));
      const signature = service && parseSignature(await show(`show State:/Network/Service/${service}/IPv4`));
      return { id: signature ? createHash("sha256").update(signature).digest("hex").slice(0, 16) : null };
    },
  };
}
