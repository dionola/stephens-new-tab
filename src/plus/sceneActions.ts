import { createId } from "../db/action";
import { selectWidgets } from "../db/select";
import { db } from "../db/state";
import { DB } from "../lib";
import { AMBIENCE_KEY } from "./ambience";
import {
  MEMORY_KEY,
  Recipe,
  SCENES_KEY,
  SavedScene,
  Snapshot,
  UNDO_KEY,
  planScene,
  removedWidgets,
  sceneName,
} from "./scenes";

const THEME_KEY = "data/plus-theme" as const;
const get = (key: string): any => DB.get(db, key as any);
const put = (key: string, value: unknown) =>
  DB.put(db, key as any, value as any);

/** Capture the current layout. */
export function capture(): Snapshot {
  const background = DB.get(db, "background");
  const widgets = selectWidgets();
  const data: Record<string, unknown> = {};
  for (const id of [background.id, ...widgets.map((w) => w.id)]) {
    const d = get(`data/${id}`);
    if (d !== undefined) data[id] = d;
  }
  return {
    background,
    widgets,
    data,
    theme: get(THEME_KEY),
    ambience: get(AMBIENCE_KEY),
  };
}

/**
 * Write a snapshot to the store. Widgets that drop out are hidden, not deleted,
 * and their settings are kept so Undo (and switching back) restores them.
 * Plugin data is only written when the store doesn't already have it, or when
 * the snapshot lists it in `overwrite`.
 */
export function write(target: Snapshot) {
  const current = capture();
  for (const id of removedWidgets(current, target)) put(`widget/${id}`, null);
  put("background", target.background);
  target.widgets.forEach((w, order) => put(`widget/${w.id}`, { ...w, order }));
  for (const [id, d] of Object.entries(target.data)) {
    if (get(`data/${id}`) === undefined || target.overwrite?.includes(id)) put(`data/${id}`, d);
  }
  // Overwritten but absent from the snapshot: it had no settings of its own then.
  for (const id of target.overwrite ?? []) {
    if (!(id in target.data)) DB.del(db, `data/${id}` as any);
  }
  if (target.theme) put(THEME_KEY, target.theme);
  put(AMBIENCE_KEY, target.ambience ?? {});
  put(MEMORY_KEY, {
    ...(get(MEMORY_KEY) ?? {}),
    [target.background.key]: target.background.id,
  });
}

/** Find a Letterboxd username used before, so Cinema works first time. */
function knownLetterboxdUser(): string | null {
  for (const [, v] of DB.prefix(db, "data/")) {
    const u = (v as any)?.username;
    if (typeof u === "string" && u && "requireBackdrop" in (v as any)) return u;
  }
  return null;
}

export function applyRecipe(recipe: Recipe) {
  const current = capture();
  put(MEMORY_KEY, {
    ...(get(MEMORY_KEY) ?? {}),
    [current.background.key]: current.background.id,
  });
  const target = planScene(current, recipe, {
    memory: get(MEMORY_KEY) ?? {},
    hasData: (id) => get(`data/${id}`) !== undefined,
    newId: createId,
  });
  if (
    recipe.background?.key === "background/letterboxd" &&
    !get(`data/${target.background.id}`)
  ) {
    const username = knownLetterboxdUser();
    if (username)
      target.data[target.background.id] = {
        username,
        interval: 0,
        requireBackdrop: true,
        info: "minimal",
        kenBurns: false,
        maxRuntime: 0,
        paused: false,
      };
  }
  // Choosing a scene ends a shuffled photo mix.
  const id = target.background.id;
  const settings = target.data[id] ?? get(`data/${id}`);
  if (recipe.background?.key === "background/places" && settings?.mix) {
    target.data[id] = { ...settings, mix: undefined };
    target.overwrite = [id];
  }
  put(UNDO_KEY, { ...current, overwrite: target.overwrite });
  write(target);
}

export function applySnapshot(snapshot: Snapshot) {
  const now = capture();
  // So that undoing the undo restores these too.
  for (const id of snapshot.overwrite ?? []) {
    const d = get(`data/${id}`);
    if (d !== undefined) now.data[id] = d;
  }
  put(UNDO_KEY, { ...now, overwrite: snapshot.overwrite });
  write(snapshot);
}

/** Undo the last scene change (pressing it again redoes). */
export function undoScene(): boolean {
  const undo = get(UNDO_KEY) as Snapshot | undefined;
  if (!undo) return false;
  applySnapshot(undo);
  return true;
}

export const savedScenes = (): SavedScene[] => get(SCENES_KEY) ?? [];

export function saveScene(name: string) {
  const clean = sceneName(name);
  if (!clean) return;
  const rest = savedScenes().filter((s) => s.name !== clean);
  put(SCENES_KEY, [
    ...rest,
    { name: clean, savedAt: Date.now(), snapshot: capture() },
  ]);
}

export function deleteScene(name: string) {
  put(
    SCENES_KEY,
    savedScenes().filter((s) => s.name !== name),
  );
}
