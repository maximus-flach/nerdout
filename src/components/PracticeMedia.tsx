"use client";
/* eslint-disable @next/next/no-img-element -- object URLs locais (blob:), sem otimização */
import { useEffect, useRef, useState } from "react";
import { MAX_MEDIA, type MediaRef } from "@/lib/practice-media";
import { addMediaFiles, deleteMedia, mediaBlob } from "@/lib/practice-media-files";
import { useItemMedia } from "@/lib/practice-store";

const tile = "relative size-18 shrink-0 overflow-hidden border-2 border-white bg-card2";

/** object URL do anexo local; revogado ao desmontar */
function useMediaUrl(owner: string, id: string) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let live = true;
    let made = "";
    void mediaBlob(owner, id).then((b) => {
      if (b && live) setUrl((made = URL.createObjectURL(b)));
    }).catch(() => {});
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [owner, id]);
  return url;
}

function Thumb({ owner, m, onOpen, onRemove }: { owner: string; m: MediaRef; onOpen: () => void; onRemove: () => void }) {
  const url = useMediaUrl(owner, m.id);
  return (
    <div className="relative flex flex-col items-center">
      <button type="button" className={tile} aria-label={m.type === "video" ? "Ver vídeo" : "Ver foto"} onClick={onOpen}>
        {url && (m.type === "image"
          ? <img src={url} alt="" className="size-full object-cover" />
          : <video src={url} muted preload="metadata" className="size-full object-cover" aria-hidden="true" />)}
        {m.type === "video" && <span className="absolute inset-0 grid place-items-center bg-black/30 text-2xl" aria-hidden="true">▶</span>}
      </button>
      <button type="button" aria-label="Remover anexo" onClick={onRemove}
        className="grid size-11 place-items-center rounded-full focus-visible:outline-2"><span className="grid size-6 place-items-center rounded-full border-2 border-white bg-bg text-xs">✕</span></button>
    </div>
  );
}

function Viewer({ owner, m, onClose }: { owner: string; m: MediaRef; onClose: () => void }) {
  const url = useMediaUrl(owner, m.id);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  // <dialog> modal: prende o foco e fecha com ESC (evento "close")
  return (
    <dialog ref={ref} onClose={onClose} aria-label={m.type === "video" ? "Vídeo da prática" : "Foto da prática"}
      className="m-auto max-h-[95vh] max-w-[95vw] bg-transparent p-0 backdrop:bg-black/90">
      <button type="button" autoFocus onClick={() => ref.current?.close()}
        className="absolute right-2 top-2 z-10 grid size-12 place-items-center border-2 border-white bg-bg text-xl" aria-label="Fechar">✕</button>
      {url && (m.type === "video"
        ? <video src={url} controls autoPlay className="max-h-[90vh] max-w-[95vw]" />
        : <img src={url} alt="Foto da prática" className="max-h-[90vh] max-w-[95vw] object-contain" />)}
    </dialog>
  );
}

/** anexos do "Fiz!" de uma atividade: aparece quando feita ou se já houver anexos */
export function ItemMedia({ itemId, done }: { itemId: string; done: boolean }) {
  const m = useItemMedia(itemId);
  if (!m.ready || (!done && !m.media.length)) return null;
  return (
    <section className="mt-5 max-w-xl" aria-label="Fotos e vídeos da atividade">
      <p className="label text-white/70">Registre como ficou</p>
      <MediaStrip owner={m.owner} media={m.media} onChange={m.set} />
    </section>
  );
}

/** miniaturas privadas (foto/vídeo) + anexar; `onChange` persiste e só depois apagamos o arquivo removido */
export function MediaStrip({ owner, media, onChange }: { owner: string; media: MediaRef[]; onChange: (next: MediaRef[]) => Promise<void> | void }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [viewing, setViewing] = useState<MediaRef>();
  const add = async (input: HTMLInputElement) => {
    const files = [...(input.files ?? [])];
    input.value = "";
    if (!files.length) return;
    setBusy(true);
    try {
      const r = await addMediaFiles(owner, files, media.length);
      if (r.media.length) {
        try { await onChange([...media, ...r.media]); } catch (e) { deleteMedia(r.media); throw e; }
      }
      setProblem(r.problem ?? "");
    } catch {
      setProblem("Não foi possível anexar.");
    } finally {
      setBusy(false);
    }
  };
  const remove = async (m: MediaRef) => {
    try {
      await onChange(media.filter((x) => x.id !== m.id));
      deleteMedia([m]);
    } catch {
      setProblem("Não foi possível remover.");
    }
  };
  const picker = "grid size-18 shrink-0 cursor-pointer place-items-center border-2 border-dashed border-white/50 text-center text-xs hover:border-white has-[:focus-visible]:outline-2";
  return (
    <div className="grid gap-1">
      <div className="flex flex-wrap gap-3 pt-2">
        {media.map((m) => (
          <Thumb key={m.id} owner={owner} m={m} onOpen={() => setViewing(m)} onRemove={() => void remove(m)} />
        ))}
        {media.length < MAX_MEDIA && (
          <>
            <label className={`${picker} ${busy ? "opacity-40" : ""}`}>
              {busy ? "…" : "📷 Câmera"}
              <input className="sr-only" type="file" accept="image/*,video/*" capture="environment" disabled={busy}
                aria-label="Anexar foto ou vídeo pela câmera" onChange={(e) => void add(e.currentTarget)} />
            </label>
            <label className={`${picker} ${busy ? "opacity-40" : ""}`}>
              {busy ? "…" : "＋ Galeria"}
              <input className="sr-only" type="file" accept="image/*,video/*" multiple disabled={busy}
                aria-label="Anexar foto ou vídeo da galeria" onChange={(e) => void add(e.currentTarget)} />
            </label>
          </>
        )}
      </div>
      <p className="text-xs text-white/60">Fotos e vídeos ficam só neste navegador; não são enviados.</p>
      {problem && <p role="alert" className="text-sm text-[#ff9ab8]">{problem}</p>}
      {viewing && <Viewer key={viewing.id} owner={owner} m={viewing} onClose={() => setViewing(undefined)} />}
    </div>
  );
}
