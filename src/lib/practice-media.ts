/**
 * Fotos/vídeos de prática: PRIVADOS e LOCAIS. O registro guarda só a referência ao arquivo no IndexedDB
 * deste navegador; nada disso vai ao Supabase (o RPC valida a sessão e não conhece `media`).
 * Lógica pura aqui (testada com node --test); E/S em practice-media-files.ts.
 */
export type MediaRef = { id: string; type: "image" | "video" };

export const MAX_MEDIA = 4;
export const MAX_BYTES = 100 * 1024 * 1024;
export const MAX_VIDEO_MS = 60_000;

/** Same duration contract as native, including one second of camera rounding. */
export function videoProblem(durationMs: number | null | undefined): string | null {
  if (typeof durationMs !== "number" || !Number.isFinite(durationMs) || durationMs <= 0) return "Não foi possível ler o vídeo.";
  return durationMs > MAX_VIDEO_MS + 1000 ? "Vídeo de até 60 s." : null;
}

/** motivo curto para recusar um arquivo escolhido, ou null se pode anexar */
export function mediaProblem(file: { type?: string; size?: number }, count: number): string | null {
  if (count >= MAX_MEDIA) return `Até ${MAX_MEDIA} anexos por registro.`;
  if (!/^(image|video)\//.test(file.type ?? "")) return "Só foto ou vídeo.";
  if ((file.size ?? 0) > MAX_BYTES) return "Arquivo maior que 100 MB.";
  return null;
}

/** só aceita referências a arquivos locais (ids gerados aqui; nunca URLs) */
export function validMedia(list: unknown): list is MediaRef[] {
  return Array.isArray(list) && list.length <= MAX_MEDIA && list.every((m) =>
    !!m && typeof m === "object" && typeof m.id === "string" && /^[\w-]{1,100}$/.test(m.id) &&
    (m.type === "image" || m.type === "video"));
}

/** cópia do registro para enviar ao servidor: sem `media` (privado, local, e o RPC recusaria o campo) */
export function withoutMedia<T extends object>(payload: T): Omit<T, "media"> {
  const { media: _drop, ...rest } = payload as T & { media?: unknown };
  void _drop;
  return rest;
}

/** registro vindo do servidor não tem `media`: mantém os anexos locais, exceto se for exclusão */
export function keepLocalMedia<T extends { deleted?: boolean }>(incoming: T, old: object | undefined): T {
  const media = (old as { media?: unknown } | undefined)?.media;
  if (!old || incoming.deleted || "media" in incoming || !validMedia(media) || !media.length) return incoming;
  return { ...incoming, media };
}
