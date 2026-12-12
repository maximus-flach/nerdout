/** Lembranças temáticas: cada coisa concluída vira um objeto ligado ao TEMA dela (ex.: série do Pelé → bola). */
import type { Item } from "./catalog";

export const MEM: Record<string, { name: string; colors: string[]; size?: [number, number] }> = {
  bola: { name: "Bola de futebol", colors: ["#f6f0e4"] }, planeta: { name: "Planeta com anéis", colors: ["#ff5d8f", "#2aabee", "#ffb21d"] },
  foguete: { name: "Foguete", colors: ["#f6f0e4", "#c2563b"] }, frasco: { name: "Frasco de laboratório", colors: ["#3ccf7a", "#8a02fc", "#2aabee"] },
  atomo: { name: "Átomo", colors: ["#b66dff", "#2aabee"] }, esquadro: { name: "Esquadro e compasso", colors: ["#ffb21d", "#2aabee"] },
  microscopio: { name: "Microscópio", colors: ["#f6f0e4", "#16141f"] }, concha: { name: "Concha", colors: ["#ffcfb8", "#f6f0e4"] },
  cristal: { name: "Cristal", colors: ["#b66dff", "#2aabee", "#3ccf7a"] }, dino: { name: "Dinossauro", colors: ["#3ccf7a", "#e0a458", "#8a02fc"], size: [.5, .3] },
  osso: { name: "Osso fóssil", colors: ["#e8d6a8"] }, cerebro: { name: "Cérebro", colors: ["#ff9ab8"] }, passaro: { name: "Passarinho", colors: ["#2aabee", "#ffb21d", "#c2563b"] },
  coluna: { name: "Coluna grega", colors: ["#f6f0e4"] }, piramide: { name: "Pirâmide", colors: ["#e0a458"] }, castelo: { name: "Castelo", colors: ["#c0c0c8", "#e8d6a8"] },
  escudo: { name: "Escudo viking", colors: ["#8a5a2b", "#c2563b"] }, globo: { name: "Globo", colors: ["#2aabee"] }, radio: { name: "Rádio antigo", colors: ["#8a5a2b", "#2f5d62"] },
  tsuru: { name: "Tsuru", colors: ["#f6f0e4", "#ff5d8f"] }, coruja: { name: "Coruja da sabedoria", colors: ["#8a5a2b", "#b66dff"] }, cofrinho: { name: "Cofrinho", colors: ["#ff9ab8", "#ffb21d"] },
  microfone: { name: "Microfone", colors: ["#16141f", "#c0c0c8"] }, notebook: { name: "Notebook", colors: ["#c0c0c8", "#16141f"] }, robo: { name: "Robô", colors: ["#c0c0c8", "#2aabee"] },
  cadeado: { name: "Cadeado", colors: ["#ffcb3d", "#c0c0c8"] }, controle: { name: "Controle", colors: ["#2b2833", "#8a02fc"] }, engrenagem: { name: "Engrenagem", colors: ["#c0c0c8", "#ffb21d"] },
  aviao: { name: "Avião", colors: ["#f6f0e4", "#2aabee"] }, bloco: { name: "Bloco de grama", colors: ["#3ccf7a"] }, xadrez: { name: "Rei do xadrez", colors: ["#16141f", "#f6f0e4"] },
  dado: { name: "Dado de RPG", colors: ["#8a02fc", "#c2563b", "#3ccf7a"] }, cubo: { name: "Cubo mágico", colors: ["#16141f"] }, cartas: { name: "Fichário de cartas", colors: ["#c2563b", "#2aabee"] },
  casinha: { name: "Maquete", colors: ["#f6f0e4", "#e0a458"] }, cavalete: { name: "Cavalete com tela", colors: ["#8a5a2b"] }, spray: { name: "Lata de spray", colors: ["#ff5d8f", "#3ccf7a", "#2aabee"] },
  gibi: { name: "Pilha de gibis", colors: ["#ffb21d", "#ff5d8f"] }, camera: { name: "Câmera", colors: ["#16141f", "#c2563b"] }, claquete: { name: "Claquete", colors: ["#16141f"] },
  mascaras: { name: "Máscaras de teatro", colors: ["#ffb21d", "#b66dff"] }, pena: { name: "Pena e tinteiro", colors: ["#f6f0e4", "#8a02fc"] }, lupa: { name: "Lupa de detetive", colors: ["#8a5a2b"] },
  abobora: { name: "Abóbora", colors: ["#ff8a00"] }, balao: { name: "Balão de fala", colors: ["#f6f0e4", "#2aabee"] }, panela: { name: "Panela", colors: ["#c2563b", "#16141f"] },
  bolo: { name: "Bolo", colors: ["#ff9ab8", "#8a5a2b"] }, vasinho: { name: "Mudinha", colors: ["#3ccf7a"] }, aquario: { name: "Aquário", colors: ["#2aabee"], size: [.5, .3] },
  martelo: { name: "Martelo", colors: ["#8a5a2b"] }, novelo: { name: "Novelo de lã", colors: ["#ff5d8f", "#b66dff", "#ffb21d"] }, cartola: { name: "Cartola", colors: ["#16141f"] },
  violao: { name: "Violão", colors: ["#e0a458", "#16141f"] }, tambor: { name: "Tambor", colors: ["#c2563b", "#2aabee"] }, fone: { name: "Fone de ouvido", colors: ["#16141f", "#8a02fc"] },
  globoDisco: { name: "Globo espelhado", colors: ["#c0c0c8"] }, tenis: { name: "Tênis", colors: ["#f6f0e4", "#ff5d8f"] }, barraca: { name: "Barraca", colors: ["#3ccf7a", "#ffb21d"], size: [.5, .5] },
  kit: { name: "Kit de primeiros socorros", colors: ["#c2563b"] }, bike: { name: "Bicicleta", colors: ["#2aabee", "#ff5d8f"], size: [.6, .2] }, skate: { name: "Skate", colors: ["#ffb21d", "#8a02fc"], size: [.5, .2] },
  carro: { name: "Carro de corrida", colors: ["#c2563b", "#2aabee"], size: [.5, .25] }, luva: { name: "Luva de luta", colors: ["#c2563b", "#2aabee"] }, zen: { name: "Almofada zen", colors: ["#b66dff", "#ffb21d"] },
  mala: { name: "Mala de viagem", colors: ["#c2563b", "#2aabee"] }, maca: { name: "Maçã do professor", colors: ["#c2563b"] }, livroAberto: { name: "Livro aberto", colors: ["#f6f0e4"] },
  vasoCeramica: { name: "Vaso de cerâmica", colors: ["#c2563b", "#2f5d62"] }, lego: { name: "Bloco de montar", colors: ["#c2563b", "#ffb21d", "#2aabee"] }, mapa: { name: "Mapa enrolado", colors: ["#e8d6a8"] },
  tv: { name: "TV retrô", colors: ["#e0a458", "#2aabee"] }, livros: { name: "Pilha de livros", colors: ["#8a02fc", "#ffb21d"] },
};

const BY_INTEREST: Record<string, string> = {
  futebol: "bola", astronomia: "planeta", "exploracao-espacial": "foguete", fisica: "atomo", quimica: "frasco", matematica: "esquadro", biologia: "microscopio",
  oceanos: "concha", geologia: "cristal", paleontologia: "dino", "corpo-humano": "microscopio", neurociencia: "cerebro", "observacao-aves": "passaro",
  "imperio-romano": "coluna", "grecia-antiga": "coluna", "egito-antigo": "piramide", "idade-media": "castelo", "mitologia-nordica": "escudo", "mitologia-grega": "coluna",
  "historia-brasil": "mapa", "segunda-guerra": "radio", "japao-samurais": "tsuru", arqueologia: "osso", geopolitica: "globo", filosofia: "coruja", psicologia: "cerebro",
  financas: "cofrinho", economia: "cofrinho", empreendedorismo: "cofrinho", debate: "microfone", programacao: "notebook", "inteligencia-artificial": "robo",
  ciberseguranca: "cadeado", "dev-jogos": "controle", robotica: "robo", engenharia: "engrenagem", "impressao-3d": "engrenagem", aviacao: "aviao", minecraft: "bloco",
  xadrez: "xadrez", "jogos-tabuleiro": "dado", "rpg-de-mesa": "dado", "cubo-magico": "cubo", "pokemon-colecao": "cartas", arquitetura: "casinha", desenho: "cavalete",
  pintura: "cavalete", manga: "gibi", quadrinhos: "gibi", "design-grafico": "cavalete", fotografia: "camera", cinema: "claquete", animacao: "claquete", grafite: "spray",
  origami: "tsuru", modelismo: "lego", lego: "lego", teatro: "mascaras", "escrita-criativa": "pena", poesia: "pena", "literatura-brasileira": "pena", fantasia: "livroAberto",
  "ficcao-cientifica": "foguete", misterio: "lupa", terror: "abobora", idiomas: "balao", culinaria: "panela", confeitaria: "bolo", fermentacao: "frasco", jardinagem: "vasinho",
  aquarismo: "aquario", marcenaria: "martelo", "costura-croche": "novelo", magica: "cartola", violao: "violao", bateria: "tambor", canto: "microfone",
  "producao-musical": "fone", "musica-rap": "microfone", danca: "globoDisco", "k-pop": "microfone", corrida: "tenis", caminhada: "tenis", acampamento: "barraca",
  "primeiros-socorros": "kit", ciclismo: "bike", skate: "skate", "formula-1": "carro", "artes-marciais": "luva", meditacao: "zen", mergulho: "concha", viagens: "mala",
  educacao: "maca", psicanalise: "cerebro", cartografia: "mapa", encadernacao: "livroAberto", ceramica: "vasoCeramica",
};
const BY_KIND: Record<string, string> = { book: "livros", film: "claquete", series: "tv", game: "controle", podcast: "microfone", video: "notebook", channel: "notebook", read: "livroAberto", activity: "frasco" };

/** objeto temático de um interesse (prática de Futebol → bola); genérico quando o tema não tem peça própria */
export const interestObject = (slug: string) => (MEM[BY_INTEREST[slug]] ? BY_INTEREST[slug] : "livroAberto");

/** objetos possíveis para um item, do mais temático ao mais genérico */
export function memoryCandidates(it: Item): string[] {
  const out = it.interests.map((i) => BY_INTEREST[i]).filter(Boolean);
  out.push(BY_KIND[it.kind] ?? "livros");
  return Array.from(new Set(out)).filter((k) => MEM[k]);
}
const VERB: Record<string, string> = { book: "leu o livro", film: "assistiu ao filme", series: "assistiu à série", game: "jogou", podcast: "ouviu o podcast", video: "assistiu ao vídeo", channel: "acompanhou o canal", read: "leu", activity: "fez a atividade" };
export const memoryReason = (it: Item, you: boolean) => `${you ? "Você" : "Essa pessoa"} ${VERB[it.kind] ?? "concluiu"} “${it.title}”`;

/** qual tema do item este objeto representa (ex.: bola → Futebol) */
export function memoryTopic(it: Item, key: string, name: (slug: string) => string | undefined): string | undefined {
  const hit = it.interests.find((i) => BY_INTEREST[i] === key);
  return hit ? name(hit) : undefined;
}
