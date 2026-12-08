/** Meu Universo: objetos do quarto desbloqueados pelo que a pessoa FEZ (itens concluídos). */
import { getInterest, getItem, type Item } from "./catalog";

export interface RoomObject {
  key: string; name: string; goal: string;
  match: (it: Item) => boolean;
}
const has = (it: Item, slugs: string[]) => it.interests.some((i) => slugs.includes(i));
const cat = (it: Item, c: string) => it.interests.some((i) => getInterest(i)?.category === c);

export const ROOM_OBJECTS: RoomObject[] = [
  { key: "livro", name: "Livro na estante", goal: "Ler o primeiro livro", match: (it) => it.kind === "book" },
  { key: "violao", name: "Violão", goal: "Aprender a primeira música", match: (it) => cat(it, "Música") },
  { key: "telescopio", name: "Telescópio", goal: "Explorar astronomia", match: (it) => has(it, ["astronomia", "exploracao-espacial"]) },
  { key: "computador", name: "Computador", goal: "Aprender programação", match: (it) => has(it, ["programacao", "dev-jogos", "inteligencia-artificial", "ciberseguranca", "robotica", "impressao-3d"]) },
  { key: "artefato", name: "Artefato histórico", goal: "Fazer atividades de história", match: (it) => it.kind === "activity" && cat(it, "História") },
  { key: "tsuru", name: "Tsuru de papel", goal: "Aprender origami", match: (it) => has(it, ["origami"]) },
  { key: "tabuleiro", name: "Tabuleiro", goal: "Praticar xadrez ou jogos de tabuleiro", match: (it) => has(it, ["xadrez", "jogos-tabuleiro", "rpg-de-mesa", "cubo-magico"]) },
  { key: "camera", name: "Câmera", goal: "Aprender fotografia", match: (it) => has(it, ["fotografia", "cinema", "animacao"]) },
  { key: "planta", name: "Planta", goal: "Explorar botânica e natureza", match: (it) => has(it, ["jardinagem", "biologia", "observacao-aves"]) },
  { key: "trofeu", name: "Troféu personalizado", goal: "Criar um projeto próprio", match: (it) => it.kind === "activity" && (it.activityStyle === "criacao" || has(it, ["empreendedorismo", "escrita-criativa", "dev-jogos"])) },
];
export const DUO_OBJECT = { key: "medalha", name: "Medalha da dupla", goal: "Cumprir uma missão em dupla" };

export interface Unlocked { key: string; name: string; goal: string; items: { id: string; title: string; at?: number }[] }

/** monta o quarto a partir da lista de concluídos (id + data) */
export function buildRoom(done: { id: string; at?: number | null }[], questsDone = 0): { unlocked: Unlocked[]; locked: RoomObject[] } {
  const items = done.map((d) => ({ it: getItem(d.id), at: d.at ?? undefined })).filter((x): x is { it: Item; at: number | undefined } => !!x.it);
  const unlocked: Unlocked[] = [];
  const locked: RoomObject[] = [];
  for (const o of ROOM_OBJECTS) {
    const hit = items.filter((x) => o.match(x.it)).sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
    if (hit.length) unlocked.push({ key: o.key, name: o.name, goal: o.goal, items: hit.map((x) => ({ id: x.it.id, title: x.it.title, at: x.at })) });
    else locked.push(o);
  }
  if (questsDone > 0) unlocked.push({ ...DUO_OBJECT, items: [{ id: "", title: `${questsDone} ${questsDone === 1 ? "missão cumprida" : "missões cumpridas"} em dupla` }] });
  return { unlocked, locked };
}
