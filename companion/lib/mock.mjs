import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseFilmPage } from "./letterboxd.mjs";
import { createMockProviders as createCore, mockAsset } from "./mockCore.mjs";

export { mockAsset };

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtures = path.join(here, "..", "test", "fixtures");

/** Mock providers for the local server, with two real Letterboxd film fixtures. */
export function createMockProviders({ port }) {
  const films = [];
  try {
    films.push(parseFilmPage(fs.readFileSync(path.join(fixtures, "film-dune-part-two.html"), "utf8"), "dune-part-two"));
    films.push(parseFilmPage(fs.readFileSync(path.join(fixtures, "film-no-backdrop.html"), "utf8"), "no-mean-city"));
  } catch {}
  return createCore({ base: `http://127.0.0.1:${port}`, films, port });
}
