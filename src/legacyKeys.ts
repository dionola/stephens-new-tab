/** Copy settings saved under the app's earlier key prefix (one time). */
export function migrateLegacyKeys(storage: Storage = localStorage): void {
  try {
    for (let i = storage.length - 1; i >= 0; i--) {
      const key = storage.key(i);
      if (!key || !key.startsWith("tablissPlus.")) continue;
      const next = `diurne.${key.slice("tablissPlus.".length)}`;
      if (storage.getItem(next) === null) storage.setItem(next, storage.getItem(key)!);
      storage.removeItem(key);
    }
  } catch {
    // storage unavailable (private mode): nothing to move
  }
}
