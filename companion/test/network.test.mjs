import test from "node:test";
import assert from "node:assert/strict";
import { createNetwork } from "../lib/network.mjs";

const fake = (signature) => async (command) =>
  command.includes("Global")
    ? "<dictionary> {\n  PrimaryInterface : en0\n  PrimaryService : AB-12\n}"
    : `<dictionary> {\n  NetworkSignature : ${signature}\n  Router : 192.168.1.1\n}`;

test("network id: stable per router, different elsewhere, never the raw address", async () => {
  const home = "IPv4.Router=192.168.1.1;IPv4.RouterHardwareAddress=aa:bb:cc:dd:ee:ff";
  const a = (await createNetwork({ show: fake(home) }).id()).id;
  assert.match(a, /^[0-9a-f]{16}$/);
  assert.equal((await createNetwork({ show: fake(home) }).id()).id, a);
  assert.notEqual((await createNetwork({ show: fake(home.replace("ff", "00")) }).id()).id, a);
});

test("network id: null when offline", async () => {
  assert.deepEqual(await createNetwork({ show: async () => "  No such key\n" }).id(), { id: null });
});
