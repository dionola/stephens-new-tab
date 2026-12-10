import { lit } from "./osa.mjs";

export const LIST_SCRIPT = `(() => {
  const app = Application("Reminders");
  const lists = [];
  const items = [];
  app.lists().forEach((l) => {
    const listName = l.name();
    let colour = null;
    try { colour = l.color(); } catch (e) {}
    lists.push({ id: l.id(), name: listName, colour });
    const rs = l.reminders.whose({ completed: false });
    const ids = rs.id();
    if (!ids.length) return;
    const names = rs.name();
    const due = rs.dueDate();
    const allDay = (() => { try { return rs.alldayDueDate(); } catch (e) { return []; } })();
    const prio = rs.priority();
    const bodies = rs.body();
    let flagged = [];
    try { flagged = rs.flagged(); } catch (e) {}
    ids.forEach((id, i) => items.push({
      id, name: names[i], list: listName, listId: l.id(),
      due: due[i] || allDay[i] || null, allDay: !due[i] && !!allDay[i],
      priority: prio[i] || 0, notes: bodies[i] || null, flagged: !!flagged[i],
    }));
  });
  return JSON.stringify({ lists, items });
})()`;

export const completeScript = (id, completed = true) => `(() => {
  const app = Application("Reminders");
  const r = app.reminders.byId(${lit(id)});
  r.completed = ${completed ? "true" : "false"};
  return JSON.stringify({ ok: true });
})()`;

export function addScript({ name, list, due, notes, priority }) {
  if (!name || typeof name !== "string") throw new Error("name is required");
  return `(() => {
    const app = Application("Reminders");
    const listName = ${lit(list)};
    let target = app.defaultList();
    if (listName) {
      const found = app.lists.whose({ name: listName })();
      if (found.length) target = found[0];
    }
    const props = { name: ${lit(name)} };
    const due = ${lit(due)};
    if (due) props.dueDate = new Date(due);
    const notes = ${lit(notes)};
    if (notes) props.body = notes;
    const priority = ${lit(priority)};
    if (priority) props.priority = priority;
    const r = app.Reminder(props);
    target.reminders.push(r);
    return JSON.stringify({ ok: true, id: r.id(), list: target.name() });
  })()`;
}

/** Sort reminders: overdue/dated first (by date), then priority, then name. */
export function sortReminders(items) {
  const prioRank = (p) => (p === 0 ? 10 : p); // 1 = high in Reminders
  return [...items].sort((a, b) => {
    const ad = a.due ? Date.parse(a.due) : Infinity;
    const bd = b.due ? Date.parse(b.due) : Infinity;
    if (ad !== bd) return ad - bd;
    if (a.flagged !== b.flagged) return a.flagged ? -1 : 1;
    const ap = prioRank(a.priority);
    const bp = prioRank(b.priority);
    if (ap !== bp) return ap - bp;
    return a.name.localeCompare(b.name);
  });
}

/**
 * Reminders via JXA are slow (seconds), so keep a cache that refreshes in
 * the background and serve instantly from memory.
 */
export function createReminders({ run, ttl = 60_000 }) {
  let cache = null;
  let cachedAt = 0;
  let inflight = null;

  const refresh = () => {
    if (!inflight) {
      inflight = run(LIST_SCRIPT, { timeout: 60000 })
        .then((raw) => {
          cache = { lists: raw.lists || [], items: sortReminders(raw.items || []) };
          cachedAt = Date.now();
          return cache;
        })
        .finally(() => (inflight = null));
    }
    return inflight;
  };

  return {
    async list({ fresh = false } = {}) {
      if (!cache || fresh) await refresh();
      else if (Date.now() - cachedAt > ttl) refresh().catch(() => {});
      return { ...cache, cachedAt };
    },
    async complete(id, completed = true) {
      if (!id) throw new Error("id is required");
      const res = await run(completeScript(id, completed));
      if (cache && completed) {
        cache = { ...cache, items: cache.items.filter((r) => r.id !== id) };
      }
      refresh().catch(() => {});
      return res;
    },
    async add(input) {
      const res = await run(addScript(input));
      await refresh().catch(() => {});
      return res;
    },
    warm: () => refresh().catch(() => {}),
  };
}
