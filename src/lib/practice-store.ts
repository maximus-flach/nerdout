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
type RecordRow = {
  key: string;
  owner: string;
  kind: "session" | "mission";
  payload: PracticeSession | PersonalMission;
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
  expected?: PracticeSession | PersonalMission,
) {
  const db = await database();
  try {
    await new Promise<void>((ok, no) => {
      const t = db.transaction("events", "readwrite");
      const store = t.objectStore("events");
      const read = store.get(row.key);
      read.onsuccess = () => {
        const old = read.result as RecordRow | undefined;
        if (
          !old ||
          (expected && stable(old.payload) === stable(expected)) ||
          row.payload.updatedAt > old.payload.updatedAt ||
          (row.payload.updatedAt === old.payload.updatedAt &&
            (row.payload.deleted ||
              (!old.payload.deleted &&
                stable(row.payload) === stable(old.payload))))
        )
          store.put(row);
      };
      t.oncomplete = () => ok();
      t.onerror = () => no(t.error);
      t.onabort = () => no(t.error);
    });
  } finally {
    db.close();
  }
  window.dispatchEvent(new Event("nerdout-practice"));
  if (typeof BroadcastChannel !== "undefined") {
    const c = new BroadcastChannel("nerdout-practice");
    c.postMessage("refresh");
    c.close();
  }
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
    payload: PracticeSession | PersonalMission,
    kind: "session" | "mission" = "session",
  ) => {
    if (!owner) throw new Error("Aguarde a identificação da conta.");
    if (!validPracticeRecord(payload, kind))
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
            p_payload: row.payload,
          },
        );
        if (error) throw error;
        if (epoch !== practiceGeneration()) return;
        if (!validPracticeRecord(canonical, row.kind))
          throw new Error("Resposta de sincronização inválida.");
        await persist(
          { ...row, payload: canonical, dirty: false },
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
            payload: remote.payload,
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
        .map((r) => r.payload as PracticeSession),
    ),
    missions: rows
      .filter((r) => r.kind === "mission")
      .map((r) => r.payload as PersonalMission),
    save,
    sync,
    syncStatus,
    error,
    pending: rows.filter((r) => r.dirty).length,
  };
}
