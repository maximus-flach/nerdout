import { wipeMedia } from "./practice-media-files";
let generation = 0;
export const practiceGeneration = () => generation;
/** Account erasure/reset hook; no auth imports (avoid account/store cycles). */
export async function eraseLocalPractice(owner?: string): Promise<void> {
  generation++;
  if (typeof indexedDB === "undefined") return;
  // fotos/vídeos de prática só existem neste navegador
  await wipeMedia(owner);
  return new Promise((ok, no) => {
    const open = indexedDB.open("nerdout-practice-v1", 1);
    open.onupgradeneeded = () => {
      open.result
        .createObjectStore("events", { keyPath: "key" })
        .createIndex("owner", "owner");
    };
    open.onerror = () => no(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction("events", "readwrite");
      const store = transaction.objectStore("events");
      if (!owner) store.clear();
      else {
        const request = store
          .index("owner")
          .openCursor(IDBKeyRange.only(owner));
        request.onsuccess = () => {
          const cursor = request.result;
          if (cursor) {
            cursor.delete();
            cursor.continue();
          }
        };
      }
      transaction.oncomplete = () => {
        db.close();
        window.dispatchEvent(new Event("nerdout-practice"));
        ok();
      };
      transaction.onerror = () => {
        db.close();
        no(transaction.error);
      };
    };
  });
}
