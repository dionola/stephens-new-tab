import { lit } from "./osa.mjs";

const EXCLUDED_FOLDERS = ["Recently Deleted", "Nylig slettet", "Zuletzt gelöscht"];

export const listScript = (limit) => `(() => {
  const app = Application("Notes");
  const excluded = ${lit(EXCLUDED_FOLDERS)};
  const out = [];
  const folders = [];
  app.accounts().forEach((acc) => {
    const accName = acc.name();
    acc.folders().forEach((f) => {
      const fname = f.name();
      if (excluded.indexOf(fname) !== -1) return;
      const ns = f.notes;
      const ids = ns.id();
      folders.push({ name: fname, account: accName, count: ids.length });
      if (!ids.length) return;
      const names = ns.name();
      const mods = ns.modificationDate();
      let locked = [];
      try { locked = ns.passwordProtected(); } catch (e) {}
      ids.forEach((id, i) => out.push({
        id, title: names[i], folder: fname, account: accName,
        modified: mods[i], locked: !!locked[i],
      }));
    });
  });
  out.sort((a, b) => new Date(b.modified) - new Date(a.modified));
  const top = out.slice(0, ${Number(limit) || 30});
  top.forEach((n) => {
    if (n.locked) return;
    try { n.snippet = app.notes.byId(n.id).plaintext().slice(0, 600); } catch (e) {}
  });
  return JSON.stringify({ notes: top, folders, total: out.length });
})()`;

export const readScript = (id) => `(() => {
  const app = Application("Notes");
  const n = app.notes.byId(${lit(id)});
  return JSON.stringify({
    id: n.id(), title: n.name(), body: n.plaintext(), html: n.body(),
    modified: n.modificationDate(), folder: n.container().name(),
  });
})()`;

export const openScript = (id) => `(() => {
  const app = Application("Notes");
  app.notes.byId(${lit(id)}).show();
  app.activate();
  return JSON.stringify({ ok: true });
})()`;

export function createScript({ title, body, folder }) {
  if (!title) throw new Error("title is required");
  return `(() => {
    const app = Application("Notes");
    const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const title = ${lit(title)};
    const body = ${lit(body || "")};
    const html = "<div><h1>" + esc(title) + "</h1></div>" +
      body.split("\\n").map((l) => "<div>" + (esc(l) || "<br>") + "</div>").join("");
    const folderName = ${lit(folder)};
    let target = app.defaultAccount().defaultFolder();
    if (folderName) {
      const found = app.defaultAccount().folders.whose({ name: folderName })();
      if (found.length) target = found[0];
    }
    const note = app.Note({ body: html });
    target.notes.push(note);
    return JSON.stringify({ ok: true, id: note.id(), folder: target.name() });
  })()`;
}

/** Remove the title line that Notes repeats at the start of plaintext. */
export function cleanSnippet(title, text) {
  if (!text) return "";
  let s = String(text).replace(/\r/g, "");
  if (title && s.startsWith(title)) s = s.slice(title.length);
  return s.replace(/[ \t\u00a0]{2,}/g, " ").replace(/\n{2,}/g, "\n").trim();
}

export function filterNotes(notes, { query, folder } = {}) {
  let out = notes;
  if (folder) out = out.filter((n) => n.folder === folder);
  if (query) {
    const q = query.toLowerCase();
    out = out.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        (n.snippet || "").toLowerCase().includes(q),
    );
  }
  return out;
}

export function createNotes({ run, ttl = 60_000, limit = 60 }) {
  let cache = null;
  let cachedAt = 0;
  let inflight = null;

  const refresh = () => {
    if (!inflight) {
      inflight = run(listScript(limit), { timeout: 60000 })
        .then((raw) => {
          cache = {
            folders: raw.folders || [],
            total: raw.total || 0,
            notes: (raw.notes || []).map((n) => ({
              ...n,
              snippet: cleanSnippet(n.title, n.snippet),
            })),
          };
          cachedAt = Date.now();
          return cache;
        })
        .finally(() => (inflight = null));
    }
    return inflight;
  };

  return {
    async list({ fresh = false, query, folder, limit: max } = {}) {
      if (!cache || fresh) await refresh();
      else if (Date.now() - cachedAt > ttl) refresh().catch(() => {});
      const notes = filterNotes(cache.notes, { query, folder });
      return { ...cache, notes: max ? notes.slice(0, max) : notes, cachedAt };
    },
    read: (id) => run(readScript(id)),
    open: (id) => run(openScript(id)),
    async create(input) {
      const res = await run(createScript(input));
      refresh().catch(() => {});
      return res;
    },
    warm: () => refresh().catch(() => {}),
  };
}
