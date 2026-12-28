import { TIMELINE_STORAGE_KEY, normalizeScopes } from "./scopes";
import { CODEX_STORAGE_KEY, readCodexStore, writeCodexStore } from "./storage";

// Mirror SQLite's membership triggers in the synthetic browser store.
export function changeMembership(change: () => void) {
  const keys = ["my_book_writer_books", "my_book_writer_series", CODEX_STORAGE_KEY, TIMELINE_STORAGE_KEY];
  const before = keys.map(key => localStorage.getItem(key));
  const store = readCodexStore();
  const original = JSON.stringify(store);
  try {
    normalizeScopes(store);
    change();
    normalizeScopes(store);
    if (JSON.stringify(store) !== original) writeCodexStore(store);
  } catch (error) {
    keys.forEach((key, i) => {
      if (localStorage.getItem(key) === before[i]) return;
      if (before[i] === null) localStorage.removeItem(key);
      else localStorage.setItem(key, before[i]);
    });
    throw error;
  }
}
