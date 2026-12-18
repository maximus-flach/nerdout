/** Entrada no NerdOut (onboarding): textos, objeto 3D de cada opção e escolha de temas. Compartilhado com o app
 *  (mobile/scripts/sync-shared.mjs). Os VALORES vêm de personalization.ts; aqui ficam só rótulo + objeto. */
import { BASELINES, COHORTS, COMMITMENTS, EXPLORATION, GOALS, MINUTES, OBSTACLES, ORIGINS, SATISFACTION } from "@/lib/personalization";
import { CATEGORIES, INTERESTS, type Interest } from "@/lib/catalog";
import type { Objeto } from "@/lib/objetos";

export type Opt<T> = { v: T; label: string; obj: Objeto; sub?: string };
const zip = <T,>(values: readonly T[], rows: [string, Objeto, string?][]): Opt<T>[] => values.map((v, i) => ({ v, label: rows[i][0], obj: rows[i][1], sub: rows[i][2] }));

export const OPT = {
  cohort: zip(COHORTS, [["Menor de 18", "foguete"], ["18 a 24", "fone"], ["25 a 34", "notebook"], ["35 a 44", "calendario"], ["45 ou mais", "livros"], ["Prefiro não dizer", "balao"]]),
  baseline: zip(BASELINES, [["Menos de 1 h", "estrela"], ["1 a 3 h", "relogio"], ["3 a 5 h", "celular"], ["5 a 7 h", "ampulheta"], ["Mais de 7 h", "raio"], ["Não sei", "balao"]]),
  satisfaction: zip(SATISFACTION, [["Quero mudar bastante", "foguete"], ["Depende do dia", "dado"], ["Gosto de como está", "coracao"]]),
  obstacles: zip(OBSTACLES, [["Pouco tempo", "relogio"], ["Orçamento apertado", "moeda"], ["Faltam materiais", "bau"], ["Falta companhia", "pessoas"], ["Difícil manter o ritmo", "calendario"], ["Não sei por onde começar", "mapa"], ["Ainda não sei do que gosto", "lupa"], ["Acabo rolando as redes", "celular"]]),
  goals: zip(GOALS, [["Sair da tela", "tenda"], ["Aprender fazendo", "lampada"], ["Criar projetos", "martelo"], ["Relaxar", "fone"], ["Fazer coisas com alguém", "pessoas"], ["Rolar menos as redes", "celular"], ["Ganhar conhecimento", "livros"], ["Descobrir interesses", "lupa"], ["Criar uma rotina", "calendario"]]),
  exploration: zip(EXPLORATION, [["Vídeos", "video"], ["Livros e artigos", "livro"], ["Mão na massa", "martelo"], ["Jogos", "controle"], ["Missões em dupla", "pessoas"], ["Projetos", "lampada"]]),
  minutes: zip(MINUTES, [["5 min", "ampulheta", "Uma pausa curta"], ["15 min", "relogio", "Cabe em qualquer dia"], ["30 min", "relogio", "Dá para começar algo"], ["1 hora", "foguete", "Tempo para mergulhar"], ["Mais de 1 hora", "trofeu", "Modo imersão"]]),
  commitment: zip(COMMITMENTS, [["2 dias", "chama", "Um teste rápido"], ["5 dias", "chama", "Uma semana útil"], ["7 dias", "chama", "Uma semana inteira"], ["14 dias", "medalha", "Duas semanas: vira hábito"]]),
  origin: zip(ORIGINS, [["Instagram", "celular"], ["TikTok", "nota"], ["YouTube", "video"], ["Dev Maximus", "perfil"], ["Google", "lupa"], ["Amigos", "pessoas"], ["Outro", "balao"]]),
};
export const AGE_BANDS: Opt<"below11" | "11-12" | "13-15" | "16-17">[] = [
  { v: "below11", label: "Menos de 11", obj: "dado" }, { v: "11-12", label: "11 a 12", obj: "foguete" }, { v: "13-15", label: "13 a 15", obj: "controle" }, { v: "16-17", label: "16 a 17", obj: "fone" },
];

/** temas que abrem a escolha (conhecidos e variados); o resto fica nas categorias */
export const POPULAR = ["astronomia", "minecraft", "desenho", "futebol", "programacao", "culinaria", "violao", "mitologia-grega", "fotografia", "jogos-tabuleiro",
  "rpg-de-mesa", "manga", "paleontologia", "robotica", "skate", "k-pop", "cinema", "fantasia", "egito-antigo", "xadrez", "lego", "inteligencia-artificial",
  "psicologia", "oceanos", "animais-selvagens", "pets", "dev-jogos", "escrita-criativa", "danca", "pintura"];

/** temas mostrados na etapa de interesses: populares (sem categoria) ou a categoria inteira, respeitando a idade */
export function pickable(category: string | null, maxAge: number): Interest[] {
  const ok = (i: Interest | undefined): i is Interest => !!i && i.minAge <= maxAge;
  if (!category) return POPULAR.map((s) => INTERESTS.find((i) => i.slug === s)).filter(ok);
  return INTERESTS.filter((i) => i.category === category && ok(i));
}
export const PICK_CATEGORIES = CATEGORIES;
/** quantos temas cada categoria tem para a idade (para o contador das abas) */
export const countFor = (category: string, maxAge: number) => INTERESTS.filter((i) => i.category === category && i.minAge <= maxAge).length;
