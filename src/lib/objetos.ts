/** Objetos 3D do NerdOut: o sistema de ícones do app (site e celular). Modelados em brand/objetos3d/estudio.html,
 *  renderizados em app/public/art/objetos3d/<nome>.webp e mobile/assets/objetos3d/<nome>.png.
 *  Regra: onde antes havia glifo/emoji de tipo, categoria, menu ou loja, usar o objeto. */
import type { Kind } from "@/lib/catalog";

export const OBJETOS = [
  "livro", "controle", "dado", "frasco", "fone", "trofeu", "paleta", "foguete", "bola", "chama", "bau", "lampada", "balao", "tenda", "martelo",
  "medalha", "violao", "atomo", "mapa", "video", "tv", "claquete", "microfone", "jornal", "casa", "lupa", "alvo", "livros", "perfil", "globo",
  "templo", "raio", "notebook", "robo", "nota", "novelo", "celular", "relogio", "moeda", "coracao", "calendario", "pessoas", "sacola",
  "ampulheta", "estrela", "tesoura",
] as const;
export type Objeto = (typeof OBJETOS)[number];

/** tipo de conteúdo → objeto */
export const KIND_OBJ: Record<Kind, Objeto> = {
  video: "video", channel: "tv", book: "livro", film: "claquete", series: "tv", game: "controle", podcast: "microfone", activity: "martelo", read: "jornal",
};

/** categoria de kit → objeto */
export const CATEGORY_OBJ: Record<string, Objeto> = {
  "Ciência": "atomo", "História": "templo", "Mitologia": "raio", "Humanidades": "balao", "Tecnologia": "robo", "Jogos": "controle",
  "Arte": "paleta", "Literatura": "livros", "Idiomas": "globo", "Mão na massa": "martelo", "Música": "nota", "Esporte": "bola",
  "Ar livre": "tenda", "Artes e ofícios": "novelo",
};
export const categoryObj = (category: string): Objeto => CATEGORY_OBJ[category] ?? "estrela";

/** abas principais → objeto */
export const NAV_OBJ: Record<string, Objeto> = {
  "/": "casa", "/explorar/": "lupa", "/fazer/": "martelo", "/missoes/": "alvo", "/biblioteca/": "livros", "/perfil/": "perfil",
};

/** produto da vitrine → objeto (pelo nome; sem acerto, sacola) */
const SHOP: [RegExp, Objeto][] = [
  [/livro|box |atlas|guia|antologia|mangá|hq|gibi|dicionário|método|o diário|romance/i, "livro"], [/xadrez|tabuleiro|jogo de|catan|war|uno|baralho|cartas|dados|dixit|azul/i, "dado"],
  [/controle|videogame|console|joystick|volante|headset|mouse|teclado gamer|gamer/i, "controle"], [/fone|headphone/i, "fone"], [/microfone|pop filter|pedestal/i, "microfone"],
  [/violão|guitarra|ukulele|afinador|capotraste|palheta|encordo|cavaquinho|baixo/i, "violao"], [/teclado musical|piano|flauta|pandeiro|tamborim|zabumba|triângulo|berimbau|gaita|kalimba|bateria|baqueta|cajon|metrônomo|xilofone|acordeon|atabaque|ganzá|chocalho/i, "nota"],
  [/pincel|tinta|aquarela|paleta|lápis|caneta|marcador|sketchbook|papel|tela|nanquim|posca|lettering|caderno/i, "paleta"], [/microscópio|lâmina|lupa|petri|química|tubo|béquer|experiment|cristal|ímã|prisma|lente/i, "frasco"],
  [/telescóp|binócul|planisfério|luneta|foguete/i, "foguete"], [/bola|raquete|cone|corda|patins|skate|capacete|joelheira|luva|tênis de|bicicleta|bike|prancha|natação|snorkel/i, "bola"],
  [/barraca|saco de dormir|lanterna|mochila|bússola|apito|manta|garrafa|isolante|canivete|trilha|camping/i, "tenda"], [/ferramenta|chave|alicate|martelo|trena|solda|cola quente|serra|lixa|grampo|parafus/i, "martelo"],
  [/arduino|robô|raspberry|led|protoboard|circuito|eletrônic|drone|impressora 3d|filamento/i, "robo"], [/relógio|timer|cronômetro|ampulheta/i, "relogio"],
  [/agulha|linha|lã|crochê|tricô|costura|bordado|macramê|miçanga|tecido|feltro/i, "novelo"], [/mapa|globo/i, "globo"], [/medalha|troféu/i, "trofeu"],
  [/semente|vaso|horta|terrário|regador|planta/i, "tenda"], [/câmera|tripé|ring light|iluminador|chroma/i, "video"],
];
export const shopObj = (name: string): Objeto => SHOP.find(([r]) => r.test(name))?.[1] ?? "sacola";
