/** Atividades: título curto, imagem (definitiva ou provisória) e desafio do dia personalizado. */
import META from "@/data/activity-meta.json";
import IMAGES from "@/data/activity-images.json";
import { ACTIVITIES, getInterest, type Item } from "./catalog";
import { activityEditorialMedia } from "./editorial-media";
import { calendarDay } from "./day";
import type { State } from "./store";
import { allowedItem } from "./reco";

type Meta = { short: string; n: number; sheet: number; slot: number };
const meta = META as Record<string, Meta>;
const ready = new Set(IMAGES as string[]);

export const shortTitle = (it: Item) => meta[it.id]?.short ?? it.title;
export const categoryOf = (it: Item) => getInterest(it.interests[0])?.category ?? "Mão na massa";
export const topicOf = (it: Item) => getInterest(it.interests[0])?.name ?? "";
/** caminho relativo da ilustração definitiva, ou null enquanto ela não existe */
export const activityImage = (it: Item) => (ready.has(it.id) ? `art/atividades/${it.id}.webp` : activityEditorialMedia(it.id)?.path ?? null);

function hash(text: string) { let h = 2166136261; for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const minutes = (d?: string) => (d && /^(\d+) min/.test(d) ? parseInt(d) : d?.includes("h") ? 60 * (parseInt(d) || 1) : 90);

/**
 * Desafio do dia por pessoa: muda todo dia, prefere os interesses dela, algo ainda não feito,
 * curto o bastante para caber no tempo livre informado. Determinístico (mesmo dia = mesmo desafio).
 */
export function dailyChallenge(s: State, who = "", date = new Date()): Item | null {
  const day = calendarDay(date.getTime(), s.personalization?.timezone);
  const pool = ACTIVITIES.filter((a) => allowedItem(a, s) && !s.items[a.id]?.dismissed && s.items[a.id]?.status !== "done");
  if (!pool.length) return null;
  const mine = pool.filter((a) => a.interests.some((i) => s.interests[i] !== undefined));
  const free = ({ "Menos de 30 min": 30, "30 min a 1 h": 60, "1 a 2 h": 120 } as Record<string, number>)[s.freeTime ?? ""] ?? 0;
  const fits = (list: Item[]) => (free ? list.filter((a) => minutes(a.duration) <= free) : list);
  const list = [fits(mine), mine, fits(pool), pool].find((l) => l.length)!;
  return [...list].sort((a, b) => a.id.localeCompare(b.id))[hash(day + "|" + who) % list.length];
}
