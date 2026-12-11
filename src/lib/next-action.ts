import { ACTIVITIES, ITEMS, getInterest, getItem, INTERESTS, type Interest, type Item } from "./catalog";
import { calendarDay } from "./day";
import { allowedItem } from "./reco";
import { ageFloor, type State } from "./store";

export interface ActionContext {
  minutes: number;
  energy: "low" | "any" | "high";
  mode: "offscreen" | "digital" | "any";
  budget: "zero" | "small" | "any";
  intent: "new" | "continue";
}
export const DEFAULT_CONTEXT: ActionContext = { minutes: 15, energy: "any", mode: "any", budget: "any", intent: "new" };
export interface ActionSuggestion { item: Item; minutes: number; reason: string }

export function durationInMinutes(item: Item) {
  if (item.kind !== "activity") return item.minutes && item.minutes > 0 ? Math.ceil(item.minutes) : undefined;
  const match = /^(\d+) (min|h)$/.exec(item.duration ?? "");
  return match ? Number(match[1]) * (match[2] === "h" ? 60 : 1) : undefined;
}

function budgetMaximum(item: Item) {
  const match = /^R\$ (\d+)(?:[–-](\d+))?(?: \(estimado\))?$/.exec(item.cost ?? "");
  return match ? Number(match[2] ?? match[1]) : Infinity;
}

function actionMode(item: Item) {
  if (item.kind !== "activity") return ["book", "read"].includes(item.kind) ? "any" : "digital";
  const text = [item.title, item.materials, item.description].join(" ");
  return /\b(celular|internet|computador|online|app|video|vídeo|site|digital|câmera|console|software|youtube|tela)\b/i.test(text) ? "digital" : "offscreen";
}

export function suggestActions(s: State, context: ActionContext, activityOnly = false, focus?: readonly string[]): ActionSuggestion[] {
  const pool = activityOnly ? ACTIVITIES : [...new Map([...Object.values(s.ext), ...ITEMS].map((item) => [item.id, item])).values()];
  const p = s.personalization;
  const discover = p?.obstacles?.includes("interests") || p?.goals?.includes("discover");
  return pool.flatMap((item) => {
    const status = s.items[item.id];
    if (!allowedItem(item, s) || status?.dismissed || status?.status === "done") return [];
    if ((context.intent === "continue") !== (status?.status === "started")) return [];
    const minutes = durationInMinutes(item);
    if (!minutes || minutes > context.minutes || (!item.url && item.kind !== "activity")) return [];
    const mode = actionMode(item);
    if (context.mode !== "any" && context.mode !== mode) return [];
    const maxCost = budgetMaximum(item);
    if (context.budget !== "any" && maxCost > (context.budget === "zero" ? 0 : 20)) return [];
    if (item.kind === "activity" && /\b(por três noites|amanhã|durante a semana|em três momentos|por uma semana)\b/i.test(item.description ?? "")) return [];
    const lowEnergy = item.kind !== "activity" || ["observacao", "leitura", "historia"].includes(item.activityStyle ?? "") || minutes <= 5;
    if (context.energy === "low" && !lowEnergy || context.energy === "high" && lowEnergy) return [];

    const interest = item.interests.find((slug) => (focus ?? Object.keys(s.interests)).includes(slug));
    if (focus?.length && !interest) return [];
    const reasons: string[] = [];
    let score = interest ? (discover ? 4 : 12) * (s.interests[interest] ?? 1) : 0;
    if (interest) reasons.push(`Seu interesse em ${getInterest(interest)?.name ?? interest}`);
    const prefer = (condition: boolean | undefined, points: number, reason: string) => {
      if (condition) { score += points; reasons.push(reason); }
    };
    prefer(p?.obstacles?.some((x) => x === "time" || x === "consistency"), (context.minutes - minutes) / 3, "Um passo curto para retomar");
    prefer(p?.obstacles?.includes("money") && maxCost === 0, 9, "Sem custo indicado");
    prefer(p?.obstacles?.includes("materials") && !!item.materials?.trim() && item.materials.split(/[;,]/).length <= 2, 5, "Poucos materiais listados");
    prefer(p?.obstacles?.includes("company") && item.activityStyle !== "colaboracao" && !/alguém|amig[oa]|dupla/i.test(item.title), 4, "Dá para começar por conta própria");
    prefer(p?.goals?.includes("offscreen") && mode === "offscreen", 8, "Prática longe da tela");
    prefer(p?.goals?.includes("create") && item.activityStyle === "criacao", 8, "Você cria algo");
    prefer(p?.goals?.includes("learn") && ["observacao", "experimento"].includes(item.activityStyle ?? ""), 5, "Prática de observação ou experimentação");
    prefer((p?.goals?.includes("relax") || p?.satisfaction === "low") && lowEnergy, 4, "Uma opção mais leve");
    prefer(p?.goals?.includes("connect") && item.activityStyle === "colaboracao", 5, "Atividade que dá para fazer em companhia");
    prefer(p?.exploration?.includes("projects") && item.activityStyle === "criacao", 7, "Combina com sua preferência por projetos");
    prefer(p?.obstacles?.includes("start") && item.kind === "activity" && lowEnergy, 7, "Um primeiro passo com instruções");
    prefer(discover && !interest, 9, "Um assunto novo para experimentar");
    prefer((p?.obstacles?.includes("scrolling") || p?.goals?.includes("less-scroll")) && mode === "offscreen", 9, "Uma alternativa às redes sociais");
    prefer(p?.goals?.includes("knowledge") && (["read", "book", "podcast"].includes(item.kind) || ["historia", "leitura", "observacao", "experimento"].includes(item.activityStyle ?? "")), 8, "Uma oportunidade de ganhar conhecimento");
    prefer(p?.goals?.includes("routine") && lowEnergy && minutes <= 15, 8, "Um passo que cabe na rotina");
    prefer(s.formats.includes(item.kind), 3, "Combina com seu formato preferido");
    return [{ item, minutes, score, reason: reasons.slice(0, 2).join(" · ") || `Cabe em até ${context.minutes} min` }];
  }).sort((a, b) => b.score - a.score || a.minutes - b.minutes || a.item.id.localeCompare(b.item.id)).slice(0, 3);
}

export function universeMap(s: State) {
  const floor = ageFloor(s.ageBand);
  const chosen = Object.keys(s.interests).map(getInterest).filter((item): item is Interest => !!item && item.minAge <= floor);
  const anchors = chosen.length ? chosen : INTERESTS.filter((item) => item.minAge <= floor).slice(0, 1);
  const related = new Map<string, { slug: string; name: string; from: string; why: string }>();
  for (const anchor of anchors) {
    for (const slug of anchor.related) {
      const item = getInterest(slug);
      if (item && item.minAge <= floor && !anchors.some((x) => x.slug === slug) && !related.has(slug)) {
        related.set(slug, { slug, name: item.name, from: anchor.name, why: item.why });
      }
    }
  }
  return { chosen: anchors, related: [...related.values()].slice(0, 2) };
}

export function journeyDays(s: State) {
  const journey = s.personalJourney;
  if (!journey) return 0;
  const days = new Set(s.log.flatMap((event) => {
    const entry = s.items[event.id];
    if (event.status !== "done" || event.at < journey.startedAt || entry?.status !== "done" || (entry.doneAt !== undefined && entry.doneAt !== event.at)) return [];
    const item = getItem(event.id) ?? s.ext[event.id];
    if (item?.kind !== "activity" || !allowedItem(item, s)) return [];
    return [calendarDay(event.at, s.personalization?.timezone)];
  }).filter(Boolean));
  return Math.min(journey.days, days.size);
}
