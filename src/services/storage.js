import { state, replaceList } from "../state.js";
import { initial } from "../data/defaults.js";
import { saved } from "../dom.js";

let db, listKey;
function rememberList() {
  if (location.protocol === "file:") return;
  try {
    document.cookie =
      "tierlab_list=" +
      listKey +
      "; Path=" +
      location.pathname.replace(/[^/]*$/, "") +
      "; Max-Age=31536000; SameSite=Lax" +
      (location.protocol === "https:" ? "; Secure" : "");
  } catch {} // IndexedDB remains available when cookies are blocked.
}
function save() {
  if (!db) {
    saved("Somente nesta sessão");
    return;
  }
  try {
    saved("Salvando…");
    const tx = db.transaction("lists", "readwrite");
    const store = tx.objectStore("lists");
    store.put(state, listKey);
    store.delete("current");
    tx.commit?.();
    tx.oncomplete = () => {
      rememberList();
      saved("Salvo");
    };
    tx.onabort = () => saved("Falha ao salvar");
  } catch {
    saved("Falha ao salvar");
  }
}
async function restoreList() {
  try {
    await new Promise((resolve, reject) => {
      const req = indexedDB.open("tierlab-local", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("lists");
      req.onerror = reject;
      req.onblocked = reject;
      req.onsuccess = () => {
        db = req.result;
        let cookie;
        try {
          cookie = document.cookie.match(/(?:^|; )tierlab_list=([a-f0-9-]{36})(?:;|$)/)?.[1];
        } catch {}
        const store = db.transaction("lists").objectStore("lists");
        function restore(key, data) {
          listKey = key && key !== "current" ? key : crypto.randomUUID();
          if (data) {
            const untouched =
              key === "current" && JSON.stringify(data) === JSON.stringify(initial());
            if (!untouched) replaceList(data);
            if (key === "current") save();
            else rememberList();
          }
          resolve();
        }
        function fallback() {
          const cursor = store.openCursor();
          cursor.onsuccess = () => restore(cursor.result?.key, cursor.result?.value);
          cursor.onerror = reject;
        }
        if (!cookie) return fallback();
        const read = store.get(cookie);
        read.onsuccess = () => (read.result ? restore(cookie, read.result) : fallback());
        read.onerror = reject;
      };
    });
  } catch {
    saved("Somente nesta sessão");
  }
}
export { save, restoreList };
