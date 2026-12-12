/** E/S dos anexos de prática: Blobs em IndexedDB deste navegador, separados por dono. Nunca há upload. */
import { mediaProblem, videoProblem, type MediaRef } from "./practice-media";

type FileRow = { id: string; owner: string; blob: Blob };
export const itemMediaKey = (owner: string) => "nerdout:practice:items:" + owner;

function database(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const r = indexedDB.open("nerdout-practice-media-v1", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("files", { keyPath: "id" }).createIndex("owner", "owner");
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
async function tx(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest | void) {
  const db = await database();
  try {
    return await new Promise<unknown>((ok, no) => {
      const t = db.transaction("files", mode);
      const r = fn(t.objectStore("files"));
      t.oncomplete = () => ok(r?.result);
      t.onerror = () => no(t.error);
      t.onabort = () => no(t.error);
    });
  } finally {
    db.close();
  }
}

/** foto: no máximo 1600px no maior lado, JPEG 0.8 (reencodar descarta EXIF/localização) */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Falha na foto."))), "image/jpeg", 0.8));
}

/** Read metadata locally; release decoder/object URL on success, error and timeout. */
async function videoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    const timer = setTimeout(() => done(new Error("Não foi possível ler o vídeo.")), 10000);
    const done = (error?: Error, duration = 0) => {
      clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onerror = null;
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      if (error) reject(error); else resolve(duration);
    };
    video.preload = "metadata";
    video.onloadedmetadata = () => done(undefined, video.duration * 1000);
    video.onerror = () => done(new Error("Não foi possível ler o vídeo."));
    video.src = url;
  });
}

/** guarda os arquivos escolhidos; recusa o que passar do limite e devolve o motivo */
export async function addMediaFiles(owner: string, files: File[], count: number) {
  const media: MediaRef[] = [];
  let problem: string | undefined;
  for (const file of files) {
    const p = mediaProblem(file, count + media.length);
    if (p) { problem = p; continue; }
    const type = file.type.startsWith("video/") ? "video" : "image";
    let blob: Blob;
    try {
      if (type === "video") {
        const why = videoProblem(await videoDuration(file));
        if (why) { problem = why; continue; }
      }
      blob = type === "image" ? await shrink(file) : file;
    } catch {
      problem = type === "video" ? "Não foi possível ler o vídeo." : "Formato de foto não suportado neste navegador.";
      continue;
    }
    const ref = { id: crypto.randomUUID(), type } as const;
    await tx("readwrite", (s) => s.put({ id: ref.id, owner, blob } satisfies FileRow));
    media.push(ref);
  }
  return { media, problem };
}

export async function mediaBlob(owner: string, id: string): Promise<Blob | undefined> {
  const row = (await tx("readonly", (s) => s.get(id))) as FileRow | undefined;
  return row?.owner === owner ? row.blob : undefined;
}

/** melhor esforço: apaga os arquivos de anexos removidos */
export function deleteMedia(refs: MediaRef[] | undefined) {
  if (!refs?.length || typeof indexedDB === "undefined") return;
  void tx("readwrite", (s) => { for (const m of refs) s.delete(m.id); }).catch(() => {});
}

/** apaga todos os anexos (reset do aparelho) ou só os de um dono (exclusão de conta) */
export async function wipeMedia(owner?: string) {
  if (typeof indexedDB === "undefined") return;
  try {
    for (const key of Object.keys(localStorage))
      if (key === itemMediaKey(owner ?? "") || (!owner && key.startsWith(itemMediaKey("")))) localStorage.removeItem(key);
  } catch {}
  await tx("readwrite", (s) => {
    if (!owner) return void s.clear();
    const r = s.index("owner").openCursor(IDBKeyRange.only(owner));
    r.onsuccess = () => {
      if (r.result) { r.result.delete(); r.result.continue(); }
    };
  });
}
