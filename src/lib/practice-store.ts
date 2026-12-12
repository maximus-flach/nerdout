"use client";
import { useCallback, useEffect, useState, useRef } from "react";
import { stable } from "./library-merge";
import { practiceGeneration } from "./practice-erasure";
import { useAccount, supabase } from "./account";
import {
  mergeSessions,
  validPracticeRecord,
  type PracticeSession,
  type PersonalMission,
} from "./practice";
import { keepLocalMedia, validMedia, withoutMedia, type MediaRef } from "./practice-media";
import { deleteMedia, itemMediaKey } from "./practice-media-files";
/** `media`: anexos locais (practice-media.ts); nunca sobem ao servidor */
export type LocalSession = PracticeSession & { media?: MediaRef[] };
type RecordRow = {
  key: string;
  owner: string;
  kind: "session" | "mission";
  payload: LocalSession | PersonalMission;
  dirty: boolean;
};
function database(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const r = indexedDB.open("nerdout-practice-v1", 1);
    r.onupgradeneeded = () => {
      r.result
        .createObjectStore("events", { keyPath: "key" })
        .createIndex("owner", "owner");
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
async function records(owner: string): Promise<RecordRow[]> {
  const db = await database();
  try {
    return await new Promise((ok, no) => {
      const r = db
        .transaction("events")
        .objectStore("events")
        .index("owner")
        .getAll(owner);
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  } finally {
    db.close();
  }
}
async function persist(
  row: RecordRow,
  expected?: LocalSession | PersonalMission,
) {
  const db = await database();
  let orphan: MediaRef[] | undefined;
  try {
    await new Promise<void>((ok, no) => {
      const t = db.transaction("events", "readwrite");
      const store = t.objectStore("events");
      const read = store.get(row.key);
      read.onsuccess = () => {
        const old = read.result as RecordRow | undefined;
        // servidor não devolve `media`: anexos locais sobrevivem ao sync; exclusão apaga os arquivos
        row = { ...row, payload: keepLocalMedia(row.payload, old?.payload) };
        if (
          !old ||
          // CAS sem `media`: anexar durante o envio não invalida a resposta do servidor
          (expected &&
            stable(withoutMedia(old.payload)) ===
              stable(withoutMedia(expected))) ||
          row.payload.updatedAt > old.payload.updatedAt ||
          (row.payload.updatedAt === old.payload.updatedAt &&
            (row.payload.deleted ||
              (!old.payload.deleted &&
                stable(row.payload) === stable(old.payload))))
        ) {
          store.put(row);
          if (row.payload.deleted && !old?.payload.deleted)
            orphan = (old?.payload as LocalSession | undefined)?.media;
        }
      };
      t.oncomplete = () => ok();
      t.onerror = () => no(t.error);
      t.onabort = () => no(t.error);
    });
  } finally {
    db.close();
  }
  deleteMedia(orphan);
  window.dispatchEvent(new Event("nerdout-practice"));
  if (typeof BroadcastChannel !== "undefined") {
    const c = new BroadcastChannel("nerdout-practice");
    c.postMessage("refresh");
    c.close();
  }
}
/** troca só os anexos de um registro: local, sem mudar `updatedAt` nem marcar para sincronizar */
async function persistMedia(key: string, media: MediaRef[]) {
  const db = await database();
  try {
    await new Promise<void>((ok, no) => {
      const t = db.transaction("events", "readwrite");
      const store = t.objectStore("events");
      const read = store.get(key);
      read.onsuccess = () => {
        const old = read.result as RecordRow | undefined;
        if (!old || old.kind !== "session" || old.payload.deleted)
          return t.abort();
        store.put({ ...old, payload: { ...old.payload, media } });
      };
      t.oncomplete = () => ok();
      t.onerror = () => no(t.error);
      t.onabort = () => no(t.error ?? new Error("Registro não encontrado."));
    });
  } finally {
    db.close();
  }
  window.dispatchEvent(new Event("nerdout-practice"));
}
/** anexos do "Fiz!" em atividades: só neste navegador (nunca entram na biblioteca que sincroniza) */
export function useItemMedia(itemId: string) {
  const account = useAccount();
  const owner = account.ready ? (account.session?.user.id ?? "guest") : "";
  const [state, setState] = useState<{ owner: string; media: MediaRef[] }>({
    owner: "",
    media: [],
  });
  useEffect(() => {
    if (!owner) return;
    let list: unknown = [];
    try {
      list = JSON.parse(localStorage.getItem(itemMediaKey(owner)) ?? "{}")[itemId];
    } catch {}
    const t = setTimeout(() => setState({ owner, media: validMedia(list) ? list : [] }), 0);
    return () => clearTimeout(t);
  }, [owner, itemId]);
  const set = async (media: MediaRef[]) => {
    if (!owner || !validMedia(media)) throw new Error("Confira os anexos.");
    const all = JSON.parse(localStorage.getItem(itemMediaKey(owner)) ?? "{}");
    if (media.length) all[itemId] = media;
    else delete all[itemId];
    localStorage.setItem(itemMediaKey(owner), JSON.stringify(all));
    setState({ owner, media });
  };
  return {
    owner,
    ready: !!owner && state.owner === owner,
    media: state.owner === owner ? state.media : [],
    set,
  };
}
export function usePractice() {
  const account = useAccount();
  const owner = account.ready ? (account.session?.user.id ?? "guest") : "";
  const [snapshot, setSnapshot] = useState<{
    owner: string;
    rows: RecordRow[];
  }>({ owner: "", rows: [] });
  const [error, setError] = useState("");
  const [syncStatus, setSyncStatus] = useState("Somente neste aparelho");
  const refresh = useCallback(async () => {
    if (!owner) return;
    try {
      const rows = await records(owner);
      setSnapshot({ owner, rows });
    } catch {
      setError(
        "Não foi possível abrir o histórico local. Nenhum registro será descartado.",
      );
    }
  }, [owner]);
  useEffect(() => {
    const listener = () => void refresh();
    const initial = setTimeout(listener, 0);
    window.addEventListener("nerdout-practice", listener);
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("nerdout-practice")
        : null;
    if (channel) channel.onmessage = listener;
    return () => {
      channel?.close();
      clearTimeout(initial);
      window.removeEventListener("nerdout-practice", listener);
    };
  }, [refresh]);
  const save = async (
    payload: LocalSession | PersonalMission,
    kind: "session" | "mission" = "session",
  ) => {
    if (!owner) throw new Error("Aguarde a identificação da conta.");
    const media = (payload as LocalSession).media;
    if (
      !validPracticeRecord(payload, kind) ||
      (media !== undefined && (kind !== "session" || !validMedia(media)))
    )
      throw new Error("Registro inválido.");
    if (payload.deleted) {
      payload =
        kind === "session"
          ? {
              version: 1,
              id: payload.id,
              title: "Registro excluído",
              interest: "deleted",
              timezone: "UTC",
              source: "manual",
              status: "cancelled",
              startedAt: 0,
              endedAt: 0,
              seconds: 0,
              targetMinutes: 1,
              localDate: "2000-01-01",
              updatedAt: payload.updatedAt,
              deleted: true,
            }
          : {
              version: 1,
              id: payload.id,
              title: "Missão arquivada",
              from: "2000-01-01",
              to: "2000-01-02",
              unit: "sessions",
              target: 1,
              updatedAt: payload.updatedAt,
              deleted: true,
            };
    }
    try {
      await persist({
        key: `${owner}:${kind}:${payload.id}`,
        owner,
        kind,
        payload,
        dirty: true,
      });
      setError("");
    } catch {
      setError(
        "Não foi possível salvar. Libere espaço e tente novamente antes de sair.",
      );
      throw new Error("Falha ao salvar no aparelho.");
    }
  };
  const syncing = useRef(false);
  const sync = useCallback(async () => {
    if (!owner || owner === "guest" || syncing.current) return;
    syncing.current = true;
    const epoch = practiceGeneration();
    setSyncStatus("Sincronizando…");
    try {
      const sb = supabase();
      const auth = await sb.auth.getSession();
      if (auth.data.session?.user.id !== owner) return;
      const local = await records(owner);
      for (const row of local.filter((r) => r.dirty)) {
        if ((await sb.auth.getSession()).data.session?.user.id !== owner)
          return;
        const { data: canonical, error } = await sb.rpc(
          "nerdout_practice_put",
          {
            p_kind: row.kind,
            p_owner: owner,
            p_payload: withoutMedia(row.payload),
          },
        );
        if (error) throw error;
        if (epoch !== practiceGeneration()) return;
        if (!validPracticeRecord(canonical, row.kind))
          throw new Error("Resposta de sincronização inválida.");
        await persist(
          { ...row, payload: withoutMedia(canonical as LocalSession), dirty: false },
          row.payload,
        );
      }
      let offset = 0;
      while (true) {
        if ((await sb.auth.getSession()).data.session?.user.id !== owner)
          return;
        const { data, error } = await sb
          .from("nerdout_practice_events")
          .select("kind,payload")
          .eq("user_id", owner)
          .order("kind")
          .order("id")
          .range(offset, offset + 499);
        if (error) throw error;
        for (const remote of data ?? []) {
          if (epoch !== practiceGeneration()) return;
          if (
            !["session", "mission"].includes(remote.kind) ||
            !validPracticeRecord(remote.payload, remote.kind)
          )
            throw new Error("Registro remoto inválido.");
          await persist({
            key: `${owner}:${remote.kind}:${remote.payload.id}`,
            owner,
            kind: remote.kind,
            payload: withoutMedia(remote.payload as LocalSession),
            dirty: false,
          });
        }
        if (!data || data.length < 500) break;
        offset += 500;
      }
      setSyncStatus("Histórico sincronizado");
      await refresh();
    } catch {
      setSyncStatus(
        "Histórico salvo neste aparelho; sincronização indisponível. Tente novamente.",
      );
    } finally {
      syncing.current = false;
    }
  }, [owner, refresh]);
  const rows = snapshot.owner === owner ? snapshot.rows : [];
  const pending = rows.filter((r) => r.dirty).length;
  useEffect(() => {
    const online = () => void sync();
    const timer = setTimeout(online, 1500);
    window.addEventListener("online", online);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", online);
    };
  }, [sync, pending]);
  return {
    owner,
    ready: !!owner && snapshot.owner === owner,
    sessions: mergeSessions(
      [],
      rows
        .filter((r) => r.kind === "session")
        .map((r) => r.payload as LocalSession),
    ),
    missions: rows
      .filter((r) => r.kind === "mission")
      .map((r) => r.payload as PersonalMission),
    save,
    setMedia: async (id: string, media: MediaRef[]) => {
      if (!owner || !validMedia(media)) throw new Error("Confira os anexos.");
      await persistMedia(`${owner}:session:${id}`, media);
    },
    sync,
    syncStatus,
    error,
    pending: rows.filter((r) => r.dirty).length,
  };
}
