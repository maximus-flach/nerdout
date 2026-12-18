"""Gera a planilha de produtos para links de afiliado Shopee a partir do catálogo do NerdOut.
Saída: Desktop/NerdOut/09-produtos-afiliado-shopee.xlsx (+ CSV). Preços são ESTIMATIVAS de faixa, não cotação.
Idade mínima = sugestão de segurança do produto (não do conteúdo). O link é de BUSCA na Shopee; converta em link de
afiliado no painel de afiliados e confira o anúncio (vendedor, nota, INMETRO quando for brinquedo)."""
import csv, json, urllib.parse
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

ROOT = Path("C:/Users/User/Desktop/NerdOut")
CAT = json.loads((ROOT / "app/src/data/catalog.json").read_text(encoding="utf-8"))
NAME = {i["slug"]: i["name"] for i in CAT["interests"]}

# (produto, termo de busca, faixa R$, idade mínima sugerida, prioridade 1-3, observação)
P = {
 "astronomia": [("Binóculo 10x50 para observar o céu", "binoculo 10x50", "150–400", 11, 1, "Melhor 1ª compra que telescópio barato"), ("Telescópio refrator de entrada 70mm", "telescopio refrator 70mm", "300–900", 11, 2, "Evitar 'aumento 500x' de propaganda"), ("Planisfério celeste", "planisferio celeste", "30–80", 11, 1, ""), ("Lanterna de luz vermelha", "lanterna luz vermelha", "20–50", 11, 3, "Preserva a visão noturna"), ("Tripé para celular com suporte", "tripe celular", "30–90", 11, 2, "Para fotografar a Lua"), ("Adaptador de celular para binóculo/telescópio", "adaptador celular telescopio", "25–70", 11, 2, "")],
 "exploracao-espacial": [("Kit foguete de água/ar comprimido", "foguete de garrafa pet kit", "40–120", 11, 2, "Uso com adulto, ao ar livre"), ("Maquete/LEGO de foguete ou estação espacial", "lego espaco foguete", "80–400", 11, 2, ""), ("Pôster do sistema solar", "poster sistema solar", "20–60", 11, 3, ""), ("Luminária de Lua 3D", "luminaria lua 3d", "40–120", 11, 3, ""), ("Binóculo 10x50", "binoculo 10x50", "150–400", 11, 2, "Para ver a ISS passar")],
 "fisica": [("Kit de experimentos de física", "kit experimentos fisica", "60–200", 11, 1, ""), ("Ímãs de neodímio (conjunto)", "ima neodimio kit", "20–60", 13, 2, "Perigo se engolido: não para crianças pequenas"), ("Prisma de vidro óptico", "prisma optico vidro", "20–60", 11, 1, ""), ("Pêndulo de Newton", "pendulo de newton", "30–90", 11, 3, ""), ("Lupa de mão", "lupa de mao", "15–40", 11, 3, ""), ("Kit circuito elétrico básico (pilha, LED, fios)", "kit circuito eletrico escolar", "30–90", 11, 2, "")],
 "quimica": [("Kit de química infantil certificado", "kit quimica infantil inmetro", "80–250", 11, 1, "Exigir selo INMETRO"), ("Tubos de ensaio com suporte", "tubo de ensaio com suporte", "25–70", 11, 2, ""), ("Óculos de proteção", "oculos de protecao", "10–30", 11, 1, "Sempre junto de experimentos"), ("Papel de pH / fita indicadora", "fita indicadora ph", "15–40", 11, 2, ""), ("Kit cultivo de cristais", "kit cristais crescer", "40–100", 11, 2, "Exigir INMETRO"), ("Béquer e proveta de plástico", "bequer proveta plastico", "20–60", 11, 3, "")],
 "matematica": [("Livro de sudoku e kakuro", "livro sudoku", "15–40", 11, 2, ""), ("Tangram de madeira", "tangram madeira", "15–40", 11, 1, ""), ("Compasso e esquadros (kit geometria)", "kit geometria compasso esquadro", "15–50", 11, 1, ""), ("Quebra-cabeças lógicos de madeira", "quebra cabeca logico madeira", "30–80", 11, 2, ""), ("Calculadora científica", "calculadora cientifica", "40–120", 11, 2, ""), ("Ábaco / soroban", "soroban", "25–70", 11, 3, "")],
 "biologia": [("Microscópio óptico de entrada 40–400x", "microscopio optico 400x", "200–600", 11, 1, ""), ("Lupa de mão 10x", "lupa 10x", "20–50", 11, 1, ""), ("Kit lâminas preparadas", "laminas preparadas microscopio", "40–100", 11, 2, ""), ("Pote coletor com lupa (insetos)", "pote lupa insetos", "15–40", 11, 2, "Soltar o bicho depois"), ("Guia de campo de animais/plantas", "guia de campo", "40–120", 11, 3, ""), ("Caderno de campo", "caderno de campo", "20–50", 11, 3, "")],
 "oceanos": [("Máscara e snorkel", "mascara snorkel", "50–150", 11, 1, "Sempre com supervisão"), ("Caixa organizadora para conchas", "caixa organizadora divisorias", "20–50", 11, 3, ""), ("Livro ilustrado de vida marinha", "livro vida marinha", "40–100", 11, 2, ""), ("Lupa de mão", "lupa de mao", "15–40", 11, 3, ""), ("Garrafa reutilizável (praia sem lixo)", "garrafa reutilizavel", "25–80", 11, 3, "")],
 "geologia": [("Kit de rochas e minerais com etiquetas", "kit rochas minerais colecao", "40–120", 11, 1, ""), ("Martelo de geólogo", "martelo geologo", "60–150", 13, 2, "Usar óculos de proteção"), ("Kit escavação de cristais/geodo", "geodo para quebrar", "30–90", 11, 1, ""), ("Lupa 10x", "lupa 10x", "20–50", 11, 2, ""), ("Argila para modelar vulcão", "argila para modelar", "15–40", 11, 3, "")],
 "paleontologia": [("Kit escavação de fóssil de dinossauro", "kit escavacao dinossauro", "30–90", 11, 1, ""), ("Esqueleto 3D de dinossauro para montar", "esqueleto dinossauro montar", "40–120", 11, 2, ""), ("Gesso para moldes", "gesso em po", "10–30", 11, 2, ""), ("Réplica de fóssil (amonita/dente)", "fossil amonita", "40–150", 11, 3, "Preferir réplica ou origem legal"), ("Pincéis de escavação", "kit pincel escavacao", "15–40", 11, 3, "")],
 "corpo-humano": [("Modelo anatômico do corpo (torso)", "torso anatomico", "100–300", 11, 1, ""), ("Esqueleto humano de mesa", "esqueleto humano pequeno", "60–200", 11, 2, ""), ("Estetoscópio didático", "estetoscopio", "40–120", 11, 2, ""), ("Atlas de anatomia ilustrado", "atlas de anatomia", "60–200", 13, 2, ""), ("Monitor de frequência cardíaca (pulseira)", "pulseira monitor cardiaco", "80–250", 13, 3, "")],
 "neurociencia": [("Modelo anatômico de cérebro", "cerebro anatomico modelo", "60–200", 13, 1, ""), ("Livro de ilusões de ótica", "livro ilusoes de otica", "30–80", 11, 2, ""), ("Jogos de memória e lógica", "jogo de memoria adulto", "30–80", 11, 2, ""), ("Caderno/diário de sono", "planner diario", "20–50", 13, 3, "")],
 "observacao-aves": [("Binóculo 8x42", "binoculo 8x42", "150–500", 11, 1, "Melhor para aves que 10x50"), ("Comedouro de frutas para pássaros", "comedouro passaros frutas", "20–60", 11, 1, ""), ("Guia de aves do Brasil", "guia de aves do brasil", "60–180", 11, 1, ""), ("Bebedouro para beija-flor", "bebedouro beija flor", "20–50", 11, 2, "Lavar sempre"), ("Caderno de campo", "caderno de campo", "20–50", 11, 3, "")],
 "imperio-romano": [("Maquete do Coliseu para montar", "coliseu maquete montar", "40–150", 11, 1, ""), ("Quebra-cabeça 3D Roma", "quebra cabeca 3d coliseu", "40–120", 11, 2, ""), ("Mapa histórico do Império Romano", "mapa imperio romano poster", "20–60", 11, 3, ""), ("Capacete/escudo romano de EVA (cosplay)", "capacete romano", "40–120", 11, 3, "")],
 "grecia-antiga": [("Maquete do Partenon", "partenon maquete", "40–150", 11, 2, ""), ("Livro de mitos gregos ilustrado", "mitologia grega livro ilustrado", "40–100", 11, 1, ""), ("Massa de papel machê / argila", "papel mache massa", "15–40", 11, 2, "Para a máscara de teatro"), ("Jogo de cartas mitologia", "jogo cartas mitologia grega", "40–120", 11, 3, "")],
 "egito-antigo": [("Kit escavação de múmia/pirâmide", "kit escavacao egito", "30–90", 11, 1, ""), ("Maquete de pirâmide", "piramide egito maquete", "30–100", 11, 2, ""), ("Papiro para escrever hieróglifos", "papiro folhas", "20–60", 11, 2, ""), ("Livro de hieróglifos para crianças", "livro hieroglifos", "30–80", 11, 3, "")],
 "idade-media": [("Castelo de montar (blocos ou papelão)", "castelo medieval montar", "60–250", 11, 1, ""), ("Kit caligrafia gótica (pena e tinta)", "kit caligrafia pena", "30–90", 11, 2, ""), ("Catapulta de madeira para montar", "catapulta madeira montar", "30–80", 11, 2, ""), ("Jogo Carcassonne", "carcassonne jogo", "150–250", 11, 2, "")],
 "mitologia-nordica": [("Kit de runas de madeira", "runas vikings madeira", "30–80", 11, 2, ""), ("Livro de mitologia nórdica", "mitologia nordica livro", "40–90", 13, 1, ""), ("Escudo/elmo viking de EVA (cosplay)", "escudo viking", "40–150", 11, 3, ""), ("Navio viking de madeira para montar", "barco viking montar madeira", "40–120", 11, 3, "")],
 "mitologia-grega": [("Box Percy Jackson", "box percy jackson", "100–250", 11, 1, ""), ("Livro de mitologia grega ilustrado", "mitologia grega livro ilustrado", "40–100", 11, 1, ""), ("Jogo Santorini", "santorini jogo de tabuleiro", "180–300", 11, 2, "")],
 "historia-brasil": [("Atlas histórico do Brasil", "atlas historico brasil", "40–120", 11, 1, ""), ("Quebra-cabeça mapa do Brasil", "quebra cabeca mapa do brasil", "30–90", 11, 2, ""), ("Jogo de tabuleiro história do Brasil", "jogo tabuleiro historia do brasil", "60–180", 11, 3, "")],
 "segunda-guerra": [("Kit de modelismo de avião em escala", "kit modelismo aviao escala 1/72", "60–200", 13, 1, ""), ("Atlas da Segunda Guerra", "atlas segunda guerra", "60–150", 13, 2, ""), ("Rádio AM/FM portátil (vintage)", "radio retro am fm", "60–150", 13, 3, "")],
 "japao-samurais": [("Papel de origami 15x15", "papel origami 15x15", "15–40", 11, 1, ""), ("Kit caligrafia japonesa (shodo)", "kit caligrafia japonesa", "40–120", 11, 2, ""), ("Kit hashi e tigela (culinária japonesa)", "kit sushi", "40–120", 11, 3, ""), ("Bonsai: kit de sementes e vaso", "kit bonsai sementes", "30–90", 11, 3, "")],
 "arqueologia": [("Kit escavação arqueológica", "kit escavacao arqueologia", "30–90", 11, 1, ""), ("Pincéis e espátulas de escavação", "kit pincel escavacao", "15–40", 11, 2, ""), ("Detector de metais infantil", "detector de metais infantil", "150–400", 11, 3, "Respeitar sítios protegidos por lei")],
 "geopolitica": [("Mapa-múndi político grande", "mapa mundi politico", "25–80", 11, 1, ""), ("Globo terrestre político", "globo terrestre", "80–250", 11, 1, ""), ("Atlas geográfico atualizado", "atlas geografico", "40–120", 11, 2, ""), ("Jogo War", "jogo war", "100–200", 11, 2, "")],
 "filosofia": [("O Mundo de Sofia", "o mundo de sofia livro", "40–90", 13, 1, ""), ("Baralho de perguntas filosóficas", "baralho perguntas filosofia", "30–80", 13, 2, ""), ("Caderno de reflexões", "caderno pontilhado", "20–50", 11, 3, "")],
 "psicologia": [("Planner de hábitos", "planner habitos", "25–70", 11, 1, ""), ("Livro Hábitos Atômicos", "habitos atomicos livro", "40–80", 13, 1, ""), ("Timer visual (pomodoro)", "timer pomodoro", "30–90", 11, 2, ""), ("Diário de emoções", "diario emocoes", "25–60", 11, 2, "")],
 "financas": [("Cofrinho com divisórias (poupar/gastar/doar)", "cofrinho divisorias", "20–60", 11, 1, ""), ("Planner financeiro", "planner financeiro", "25–70", 13, 1, ""), ("Jogo Banco Imobiliário", "banco imobiliario", "80–180", 11, 2, ""), ("Pai Rico, Pai Pobre para jovens", "pai rico pai pobre para jovens", "30–70", 13, 2, "")],
 "economia": [("Livro de economia para iniciantes", "economia para iniciantes livro", "30–80", 13, 1, ""), ("Jogo de tabuleiro de negociação (Catan)", "catan jogo", "200–350", 11, 2, "")],
 "empreendedorismo": [("Bloco de post-its e quadro branco", "quadro branco pequeno", "30–90", 11, 1, ""), ("Caderno de ideias / canvas", "caderno de ideias", "20–60", 11, 2, ""), ("Maquininha/cartão para vender (para adultos)", "maquininha cartao", "20–80", 18, 3, "Só para responsáveis")],
 "debate": [("Cronômetro digital", "cronometro digital", "20–50", 11, 1, ""), ("Microfone de lapela para celular", "microfone lapela celular", "30–100", 11, 2, ""), ("Fichas pautadas (index cards)", "fichas pautadas", "10–30", 11, 3, "")],
 "programacao": [("Placa Arduino Uno com kit iniciante", "kit arduino iniciante", "120–300", 11, 1, ""), ("Micro:bit", "micro bit", "150–300", 11, 2, ""), ("Raspberry Pi", "raspberry pi", "300–800", 13, 2, ""), ("Livro de lógica de programação", "logica de programacao livro", "40–100", 11, 2, ""), ("Teclado mecânico de entrada", "teclado mecanico", "120–300", 13, 3, "")],
 "inteligencia-artificial": [("Kit robô programável", "robo programavel infantil", "150–500", 11, 1, ""), ("Livro de IA para leigos", "inteligencia artificial livro", "40–100", 13, 2, ""), ("Câmera para Raspberry/visão computacional", "camera raspberry pi", "60–200", 13, 3, "")],
 "ciberseguranca": [("Chave de segurança (2FA, FIDO2)", "chave seguranca fido2", "150–350", 13, 1, ""), ("Livro de segurança digital", "seguranca da informacao livro", "40–120", 13, 2, ""), ("Raspberry Pi para laboratório caseiro", "raspberry pi", "300–800", 13, 3, "")],
 "dev-jogos": [("Controle/gamepad USB", "controle usb pc", "60–200", 11, 2, "Para testar seus jogos"), ("Mesa digitalizadora (pixel art)", "mesa digitalizadora", "150–400", 11, 1, ""), ("Caderno quadriculado (level design)", "caderno quadriculado", "15–40", 11, 2, ""), ("Dados e cartas em branco (protótipo)", "cartas em branco", "20–60", 11, 2, "")],
 "robotica": [("Kit Arduino com sensores", "kit arduino sensores", "150–350", 11, 1, ""), ("Kit robô seguidor de linha", "kit robo seguidor de linha", "80–250", 13, 1, ""), ("Ferro de solda com estação", "estacao de solda", "80–250", 13, 2, "Só com adulto"), ("Multímetro digital", "multimetro digital", "40–120", 13, 2, ""), ("Protoboard e jumpers", "protoboard jumpers", "20–50", 11, 2, "")],
 "engenharia": [("Kit de engenharia/ponte para montar", "kit ponte engenharia montar", "40–150", 11, 1, ""), ("Kit de engrenagens", "kit engrenagens educativo", "40–120", 11, 2, ""), ("Jogo de chaves de precisão", "kit chave precisao", "30–90", 11, 2, "Desmontar eletrônico velho"), ("Pistola de cola quente", "pistola cola quente", "20–60", 11, 3, "Com adulto")],
 "impressao-3d": [("Impressora 3D de entrada", "impressora 3d", "1200–3000", 13, 1, "Item caro; uso com adulto"), ("Filamento PLA", "filamento pla 1.75", "80–150", 13, 1, ""), ("Caneta 3D", "caneta 3d", "80–200", 11, 1, "Ponta quente"), ("Paquímetro digital", "paquimetro digital", "40–100", 13, 2, "")],
 "aviacao": [("Kit aviões de papel (livro)", "livro avioes de papel", "30–70", 11, 1, ""), ("Planador de isopor", "planador isopor", "20–60", 11, 1, ""), ("Maquete de avião para montar", "kit modelismo aviao", "60–200", 11, 2, ""), ("Drone de entrada", "drone iniciante", "200–600", 13, 3, "Regras da ANAC")],
 "minecraft": [("LEGO Minecraft", "lego minecraft", "100–500", 11, 1, ""), ("Livro oficial Minecraft (guia)", "livro minecraft guia", "40–90", 11, 2, ""), ("Blocos de montar compatíveis (pixel)", "blocos montar pixel art", "40–120", 11, 3, "")],
 "xadrez": [("Tabuleiro de xadrez oficial (peças Staunton)", "tabuleiro xadrez oficial", "60–200", 11, 1, ""), ("Relógio de xadrez digital", "relogio de xadrez", "80–200", 11, 2, ""), ("Livro de xadrez para iniciantes", "xadrez para iniciantes livro", "40–90", 11, 1, ""), ("Xadrez magnético de viagem", "xadrez magnetico", "30–90", 11, 3, "")],
 "jogos-tabuleiro": [("Catan", "catan jogo", "200–350", 11, 1, ""), ("Ticket to Ride", "ticket to ride jogo", "250–400", 11, 1, ""), ("Dixit", "dixit jogo", "180–300", 11, 1, ""), ("Codenames", "codenames jogo", "100–200", 11, 1, ""), ("Azul", "azul jogo de tabuleiro", "200–330", 11, 2, ""), ("Sleeves para cartas", "sleeve cartas", "20–50", 11, 3, "")],
 "rpg-de-mesa": [("Kit de dados de RPG (7 dados)", "dados rpg", "20–60", 11, 1, ""), ("Starter set D&D / Tormenta", "tormenta20 livro", "100–250", 13, 1, ""), ("Escudo do mestre", "escudo do mestre", "40–120", 13, 2, ""), ("Grid de batalha apagável", "grid batalha rpg", "40–120", 11, 2, ""), ("Miniaturas para pintar", "miniatura rpg", "30–150", 11, 3, "")],
 "cubo-magico": [("Cubo mágico 3x3 speed (Moyu/GAN)", "cubo magico moyu 3x3", "30–150", 11, 1, ""), ("Kit de cubos 2x2, 4x4, pyraminx", "kit cubo magico", "60–200", 11, 2, ""), ("Timer de speedcubing", "timer cubo magico", "40–120", 11, 3, ""), ("Lubrificante para cubo", "lubrificante cubo magico", "15–40", 11, 3, "")],
 "pokemon-colecao": [("Fichário/álbum para cartas", "fichario cartas pokemon", "40–120", 11, 1, ""), ("Sleeves e top loaders", "sleeves pokemon", "20–60", 11, 1, ""), ("Deck pronto oficial Pokémon TCG", "deck pokemon tcg oficial", "60–150", 11, 2, "Evitar cartas falsificadas"), ("Caixa organizadora de cartas", "caixa cartas organizadora", "20–60", 11, 3, "")],
 "arquitetura": [("Kit maquete (papel paraná, estilete, régua)", "kit maquete arquitetura", "40–120", 13, 1, "Estilete com adulto"), ("Escalímetro", "escalimetro", "20–50", 11, 2, ""), ("Bloco de desenho técnico / papel milimetrado", "papel milimetrado", "15–40", 11, 2, ""), ("LEGO Architecture", "lego architecture", "200–600", 11, 3, "")],
 "desenho": [("Kit lápis grafite (2H a 8B)", "kit lapis desenho", "20–70", 11, 1, ""), ("Sketchbook A5", "sketchbook a5", "20–60", 11, 1, ""), ("Borracha limpa-tipos", "borracha limpa tipos", "10–25", 11, 2, ""), ("Manequim articulado de madeira", "boneco articulado desenho", "30–80", 11, 2, ""), ("Mesa digitalizadora", "mesa digitalizadora", "150–400", 11, 3, "")],
 "pintura": [("Estojo de aquarela em pastilha", "aquarela estojo pastilha", "30–150", 11, 1, ""), ("Pincéis sintéticos (kit)", "kit pincel aquarela", "20–60", 11, 1, ""), ("Papel para aquarela 300g", "papel aquarela 300g", "30–80", 11, 1, ""), ("Tinta acrílica (kit)", "tinta acrilica kit", "40–120", 11, 2, ""), ("Cavalete de mesa", "cavalete de mesa", "40–120", 11, 3, "")],
 "manga": [("Kit canetas nanquim (fineliner)", "caneta nanquim kit", "20–70", 11, 1, ""), ("Papel para mangá / sketchbook", "sketchbook manga", "20–60", 11, 2, ""), ("Livro como desenhar mangá", "como desenhar manga livro", "30–80", 11, 1, ""), ("Marcadores à base de álcool", "marcador alcool kit", "40–150", 11, 2, "")],
 "quadrinhos": [("Kit canetas nanquim", "caneta nanquim kit", "20–70", 11, 1, ""), ("Régua e gabarito para quadros", "gabarito desenho", "15–40", 11, 3, ""), ("Livro Desvendando os Quadrinhos", "desvendando os quadrinhos", "50–100", 13, 2, "")],
 "design-grafico": [("Mesa digitalizadora", "mesa digitalizadora", "150–400", 13, 1, ""), ("Livro de tipografia/design", "livro design grafico", "50–150", 13, 2, ""), ("Caderno pontilhado", "caderno pontilhado", "20–50", 11, 3, "")],
 "fotografia": [("Tripé para celular com controle bluetooth", "tripe celular bluetooth", "30–100", 11, 1, ""), ("Kit lentes para celular (macro/grande-angular)", "lente celular macro", "30–90", 11, 1, ""), ("Ring light", "ring light", "40–120", 11, 2, ""), ("Rebatedor dobrável", "rebatedor fotografia", "30–80", 11, 3, ""), ("Câmera instantânea", "camera instantanea instax", "400–700", 11, 3, "")],
 "cinema": [("Estabilizador/gimbal de celular", "gimbal celular", "200–600", 11, 2, ""), ("Microfone de lapela para celular", "microfone lapela celular", "30–100", 11, 1, ""), ("Tripé para celular", "tripe celular", "30–90", 11, 1, ""), ("Iluminador LED portátil", "iluminador led video", "40–150", 11, 2, ""), ("Claquete", "claquete cinema", "30–80", 11, 3, "")],
 "animacao": [("Mesa de luz A4", "mesa de luz a4", "60–150", 11, 1, ""), ("Bloco de flipbook", "flipbook papel", "15–40", 11, 1, ""), ("Massinha para stop motion", "massinha modelar", "15–40", 11, 2, ""), ("Tripé para celular", "tripe celular", "30–90", 11, 2, "")],
 "grafite": [("Kit canetas posca / marcadores de tinta", "posca kit", "60–200", 13, 1, ""), ("Sketchbook grande (black book)", "sketchbook a4", "30–80", 11, 1, ""), ("Spray para artesanato (só em parede autorizada)", "tinta spray artesanato", "20–60", 16, 3, "Ventilação e autorização")],
 "origami": [("Papel origami 15x15 (100 folhas)", "papel origami 15x15", "15–40", 11, 1, ""), ("Livro de origami", "livro origami", "30–80", 11, 1, ""), ("Dobradeira de osso", "dobradeira osso", "10–30", 11, 3, "")],
 "modelismo": [("Kit de modelismo em escala", "kit modelismo", "60–250", 11, 1, ""), ("Estilete de precisão e base de corte", "base de corte a4 estilete", "30–80", 13, 2, "Lâmina: com adulto"), ("Tintas para miniatura", "tinta miniatura modelismo", "30–100", 11, 2, ""), ("Pinças e lixas", "kit pinca modelismo", "20–60", 11, 3, "")],
 "lego": [("LEGO Classic (caixa de peças)", "lego classic", "100–400", 11, 1, ""), ("Placa base de LEGO", "placa base lego", "30–80", 11, 2, ""), ("LEGO Technic", "lego technic", "150–600", 11, 2, ""), ("Organizador de peças", "organizador lego", "30–90", 11, 3, "")],
 "teatro": [("Maquiagem artística", "maquiagem artistica", "30–90", 11, 2, ""), ("Livro de jogos teatrais", "jogos teatrais livro", "40–90", 11, 1, ""), ("Máscaras neutras de teatro", "mascara teatro", "20–60", 11, 3, "")],
 "escrita-criativa": [("Caderno pautado de capa dura", "caderno capa dura", "30–80", 11, 1, ""), ("Baralho de ideias para histórias", "cartas ideias historias", "30–90", 11, 1, ""), ("Caneta tinteiro de entrada", "caneta tinteiro", "30–100", 11, 3, ""), ("Livro Sobre a Escrita (Stephen King)", "sobre a escrita stephen king", "40–80", 16, 2, "")],
 "poesia": [("Caderno de bolso", "caderno de bolso", "15–40", 11, 1, ""), ("Antologia de poesia brasileira", "antologia poesia brasileira", "30–80", 11, 2, ""), ("Máquina de escrever decorativa (vintage)", "maquina de escrever", "300–900", 13, 3, "")],
 "literatura-brasileira": [("Box Machado de Assis", "box machado de assis", "60–150", 13, 1, ""), ("Marcador de página magnético", "marcador de pagina magnetico", "10–30", 11, 3, ""), ("Luminária de leitura (clip)", "luminaria leitura livro", "20–60", 11, 2, "")],
 "fantasia": [("Box O Senhor dos Anéis", "box senhor dos aneis", "150–300", 13, 1, ""), ("Box Harry Potter", "box harry potter", "200–400", 11, 1, ""), ("Mapa da Terra-média (pôster)", "mapa terra media poster", "20–60", 11, 3, "")],
 "ficcao-cientifica": [("Box Fundação (Asimov)", "box fundacao asimov", "100–250", 13, 1, ""), ("Duna", "duna livro", "50–100", 13, 1, ""), ("Luminária de planeta/nave", "luminaria planeta", "40–120", 11, 3, "")],
 "misterio": [("Jogo de detetive (Detetive/Clue)", "jogo detetive", "60–150", 11, 1, ""), ("Box Sherlock Holmes", "box sherlock holmes", "80–200", 13, 1, ""), ("Kit de detetive infantil (lupa, pó)", "kit detetive", "30–90", 11, 2, ""), ("Escape room em caixa", "jogo escape room", "60–150", 11, 2, "")],
 "terror": [("Box Edgar Allan Poe", "box edgar allan poe", "50–120", 13, 1, ""), ("Jogo de tabuleiro de mistério/terror (classificação 13+)", "jogo tabuleiro misterio", "100–250", 13, 3, "Conferir classificação")],
 "idiomas": [("Flashcards em branco", "flashcards em branco", "15–40", 11, 1, ""), ("Fone com microfone", "fone com microfone", "40–150", 11, 2, ""), ("Dicionário bilíngue", "dicionario ingles portugues", "30–80", 11, 2, ""), ("Livros graduados (readers)", "graded readers ingles", "30–80", 11, 2, "")],
 "culinaria": [("Balança de cozinha digital", "balanca cozinha digital", "25–60", 11, 1, ""), ("Kit utensílios de silicone", "kit utensilios silicone", "40–120", 11, 2, ""), ("Faca de chef infantil/segura", "faca segura infantil", "20–60", 11, 2, "Supervisão"), ("Avental", "avental cozinha", "20–50", 11, 3, ""), ("Livro de receitas para iniciantes", "livro receitas iniciantes", "30–80", 11, 2, "")],
 "confeitaria": [("Batedeira de mão", "batedeira de mao", "80–200", 11, 1, "Com adulto"), ("Kit bicos e saco de confeitar", "kit bico confeitar", "20–60", 11, 1, ""), ("Formas de silicone", "forma silicone", "20–60", 11, 2, ""), ("Termômetro culinário", "termometro culinario", "20–50", 13, 3, "")],
 "fermentacao": [("Pote de vidro com tampa (fermento natural)", "pote vidro hermetico", "20–60", 13, 1, ""), ("Banneton (cesto de fermentação)", "banneton", "40–100", 13, 2, ""), ("Raspador de massa", "raspador de massa", "10–30", 13, 2, ""), ("Lâmina para pão (lame)", "lamina pao lame", "15–40", 16, 3, "Lâmina")],
 "jardinagem": [("Kit sementes de horta", "kit sementes horta", "15–50", 11, 1, ""), ("Kit ferramentas de jardinagem", "kit ferramentas jardinagem", "30–90", 11, 1, ""), ("Vasos autoirrigáveis", "vaso autoirrigavel", "20–60", 11, 2, ""), ("Terrário de vidro", "terrario vidro", "40–120", 11, 2, ""), ("Regador", "regador", "15–40", 11, 3, "")],
 "aquarismo": [("Aquário completo de 20–40 L", "aquario kit completo", "150–400", 11, 1, "Evitar aquário redondo pequeno"), ("Teste de parâmetros da água", "teste ph aquario", "30–100", 11, 1, ""), ("Filtro interno/hang-on", "filtro hang on", "40–120", 11, 2, ""), ("Termômetro e aquecedor", "aquecedor aquario", "30–90", 11, 2, ""), ("Plantas aquáticas fáceis", "planta aquatica facil", "20–60", 11, 3, "")],
 "marcenaria": [("Kit de ferramentas manuais (serrote, formão, grosa)", "kit marcenaria manual", "60–200", 13, 1, "Com adulto e proteção"), ("Lixas variadas", "kit lixa madeira", "10–30", 11, 2, ""), ("Grampo sargento", "grampo sargento", "20–60", 13, 2, ""), ("Óculos e luvas de proteção", "oculos luva protecao", "20–50", 11, 1, ""), ("Kit de pirografia", "pirografo", "40–120", 13, 3, "Ponta quente")],
 "costura-croche": [("Kit crochê iniciante (agulhas + fios)", "kit croche iniciante", "30–90", 11, 1, ""), ("Kit tricô iniciante", "kit trico iniciante", "30–90", 11, 2, ""), ("Kit costura básico", "kit costura", "20–60", 11, 1, ""), ("Bastidor e kit bordado", "kit bordado iniciante", "30–80", 11, 2, "")],
 "magica": [("Kit de mágica com DVD/QR de aulas", "kit magica", "40–150", 11, 1, ""), ("Baralho Bicycle", "baralho bicycle", "30–70", 11, 1, ""), ("Livro de truques de mágica", "livro truques magica", "30–80", 11, 2, ""), ("Moedas e lenços de mágica", "acessorios magica", "20–60", 11, 3, "")],
 "violao": [("Violão de entrada (nylon)", "violao iniciante", "300–700", 11, 1, ""), ("Afinador clip", "afinador clip", "20–50", 11, 1, ""), ("Capotraste", "capotraste", "15–40", 11, 2, ""), ("Encordoamento de reposição", "encordoamento nylon", "20–60", 11, 2, ""), ("Suporte de violão", "suporte violao chao", "30–80", 11, 3, ""), ("Palhetas", "kit palhetas", "10–25", 11, 3, "")],
 "bateria": [("Par de baquetas 5A", "baqueta 5a", "30–70", 11, 1, ""), ("Pad de estudo", "pad de estudo bateria", "60–180", 11, 1, ""), ("Metrônomo", "metronomo digital", "30–90", 11, 2, ""), ("Cajón", "cajon", "200–500", 11, 2, ""), ("Protetor auricular", "protetor auricular musico", "20–80", 11, 2, "")],
 "canto": [("Microfone USB", "microfone usb", "100–300", 11, 1, ""), ("Fone de retorno fechado", "fone fechado estudio", "80–250", 11, 2, ""), ("Pedestal de microfone", "pedestal microfone", "50–150", 11, 3, "")],
 "producao-musical": [("Controlador MIDI 25 teclas", "teclado controlador midi", "250–600", 13, 1, ""), ("Fone de estúdio", "fone de estudio", "150–500", 13, 1, ""), ("Interface de áudio", "interface de audio usb", "300–800", 13, 2, ""), ("Microfone condensador USB", "microfone condensador usb", "150–400", 13, 2, "")],
 "musica-rap": [("Microfone USB", "microfone usb", "100–300", 13, 1, ""), ("Pop filter", "pop filter", "20–60", 13, 2, ""), ("Caderno de rimas", "caderno de bolso", "15–40", 11, 3, "")],
 "danca": [("Tênis de dança/sapatilha", "tenis danca", "80–250", 11, 2, ""), ("Caixa de som bluetooth", "caixa de som bluetooth", "80–300", 11, 1, ""), ("Tapete antiderrapante", "tapete eva", "30–90", 11, 3, "")],
 "k-pop": [("Lightstick (oficial)", "lightstick kpop oficial", "150–400", 11, 2, "Conferir se é oficial"), ("Álbum de K-pop (oficial)", "album kpop", "80–250", 11, 2, ""), ("Livro de coreano para iniciantes", "coreano para iniciantes livro", "40–100", 11, 1, "")],
 "corrida": [("Tênis de corrida", "tenis de corrida", "150–500", 11, 1, ""), ("Pochete/cinto de corrida", "cinto corrida celular", "20–60", 11, 2, ""), ("Relógio com cronômetro/GPS", "relogio gps corrida", "150–600", 13, 2, ""), ("Garrafa de mão", "garrafa corrida", "20–60", 11, 3, "")],
 "caminhada": [("Mochila de trilha 20–30 L", "mochila trilha 30l", "80–250", 11, 1, ""), ("Bastão de caminhada", "bastao caminhada", "40–120", 11, 2, ""), ("Garrafa térmica", "garrafa termica", "40–120", 11, 2, ""), ("Apito e lanterna de cabeça", "lanterna de cabeca", "20–70", 11, 1, "Segurança")],
 "acampamento": [("Barraca para 2–3 pessoas", "barraca camping 3 pessoas", "150–500", 11, 1, ""), ("Saco de dormir", "saco de dormir", "80–250", 11, 1, ""), ("Lanterna de cabeça", "lanterna de cabeca", "20–70", 11, 1, ""), ("Isolante térmico", "isolante termico camping", "40–120", 11, 2, ""), ("Canivete multiferramenta", "canivete multiuso", "40–150", 16, 3, "Lâmina: 16+ e com adulto")],
 "primeiros-socorros": [("Kit de primeiros socorros", "kit primeiros socorros", "40–120", 11, 1, ""), ("Manual de primeiros socorros", "manual primeiros socorros livro", "30–70", 11, 2, ""), ("Manta térmica", "manta termica emergencia", "10–30", 11, 3, "")],
 "ciclismo": [("Capacete", "capacete bike", "60–200", 11, 1, "Exigir certificação"), ("Luzes dianteira e traseira", "farol bike usb", "30–90", 11, 1, ""), ("Bomba de ar", "bomba de ar bike", "30–90", 11, 2, ""), ("Kit reparo (espátula + remendo)", "kit remendo bike", "15–40", 11, 2, ""), ("Cadeado", "cadeado bike", "40–120", 11, 3, "")],
 "skate": [("Skate completo de entrada", "skate completo", "150–400", 11, 1, ""), ("Capacete e kit proteção (joelheira, cotoveleira)", "kit protecao skate", "60–200", 11, 1, ""), ("Rolamentos", "rolamento skate", "30–90", 11, 3, ""), ("Chave T para skate", "chave t skate", "15–40", 11, 3, "")],
 "futebol": [("Bola de futebol campo/society", "bola futebol society", "60–200", 11, 1, ""), ("Cones e escada de agilidade", "escada agilidade cones", "40–120", 11, 1, ""), ("Caneleira", "caneleira", "20–60", 11, 2, ""), ("Mini gol dobrável", "mini gol dobravel", "60–200", 11, 2, ""), ("Prancheta tática", "prancheta tatica futebol", "30–80", 11, 3, "")],
 "formula-1": [("Miniatura de carro de F1 1:43", "miniatura f1 1 43", "80–250", 11, 1, ""), ("LEGO de carro de F1", "lego formula 1", "150–600", 11, 2, ""), ("Pista de carrinho", "pista autorama", "150–500", 11, 3, "")],
 "artes-marciais": [("Luvas de boxe / MMA", "luva de boxe", "60–200", 11, 1, ""), ("Faixa e kimono de entrada", "kimono judo infantil", "100–300", 11, 2, ""), ("Bandagem", "bandagem boxe", "15–40", 11, 2, ""), ("Protetor bucal", "protetor bucal", "15–40", 11, 1, "")],
 "meditacao": [("Almofada de meditação (zafu)", "almofada meditacao", "60–150", 11, 1, ""), ("Tapete de ioga", "tapete yoga", "50–150", 11, 1, ""), ("Bloco de ioga", "bloco yoga", "20–60", 11, 2, ""), ("Timer/ampulheta", "ampulheta", "20–60", 11, 3, "")],
 "mergulho": [("Óculos de natação", "oculos natacao", "20–80", 11, 1, ""), ("Touca de natação", "touca natacao", "15–40", 11, 2, ""), ("Prancha de natação", "prancha natacao", "30–80", 11, 2, ""), ("Máscara e snorkel", "mascara snorkel", "50–150", 11, 2, "Sempre com supervisão")],
 "viagens": [("Mapa de raspar do mundo", "mapa de raspar", "40–100", 11, 1, ""), ("Mochila de viagem", "mochila viagem", "100–300", 11, 2, ""), ("Diário de viagem", "diario de viagem", "25–60", 11, 2, ""), ("Adaptador universal de tomada", "adaptador universal tomada", "30–80", 11, 3, "")],
 "educacao": [("Quadro branco", "quadro branco", "40–150", 11, 1, ""), ("Planner de estudos", "planner de estudos", "25–70", 11, 1, ""), ("Marca-textos", "marca texto kit", "15–40", 11, 3, ""), ("Timer pomodoro", "timer pomodoro", "30–90", 11, 2, "")],
 "psicanalise": [("Livro introdutório de Freud", "freud livro", "40–100", 16, 1, ""), ("Caderno de sonhos", "caderno pautado", "20–50", 16, 2, "")],
 "cartografia": [("Bússola de orientação", "bussola orientacao", "30–90", 11, 1, ""), ("Mapa topográfico/atlas", "atlas geografico", "40–120", 11, 2, ""), ("Globo terrestre", "globo terrestre", "80–250", 11, 2, ""), ("Régua escala e transferidor", "transferidor regua", "10–30", 11, 3, "")],
 "encadernacao": [("Kit encadernação manual (agulha, linha encerada, furador)", "kit encadernacao artesanal", "40–120", 11, 1, ""), ("Papel kraft e papel pólen", "papel kraft a4", "20–60", 11, 2, ""), ("Dobradeira de osso", "dobradeira osso", "10–30", 11, 3, ""), ("Estilete e base de corte", "base de corte a4 estilete", "30–80", 13, 2, "Lâmina: com adulto")],
 "ceramica": [("Argila de secagem ao ar", "argila secagem ao ar", "20–60", 11, 1, ""), ("Kit estecas de modelagem", "kit estecas modelagem", "20–60", 11, 1, ""), ("Torno de cerâmica infantil/elétrico pequeno", "torno ceramica", "150–600", 11, 3, ""), ("Tinta acrílica para pintar peças", "tinta acrilica kit", "40–120", 11, 2, "")],
}
import sys as _sys; _sys.path.insert(0, str(Path(__file__).parent))
from afiliados_extra import P2, MAT
P.update({k: v for k, v in P2.items() if k in NAME})
from afiliados_extra2 import P3
for _k, _v in P3.items():  # completar kits com poucos produtos (sem repetir nome)
    if _k in P: P[_k] = P[_k] + [x for x in _v if x[0] not in {y[0] for y in P[_k]}]
missing = [s for s in NAME if s not in P]
assert not missing, missing

import re as _re, unicodedata as _u, sys
def key(slug, prod):
    t = _u.normalize("NFD", prod).encode("ascii", "ignore").decode().lower()
    return slug + ":" + _re.sub(r"[^a-z0-9]+", "-", t).strip("-")[:40]
LINKS = ROOT / "app/src/data/shop-links.json"   # chave/id -> link de afiliado; vazio = link de busca
XLSX = ROOT / "09-produtos-afiliado-shopee.xlsx"
if "--importar" in sys.argv:
    # lê a coluna "Link afiliado" que o fundador preencheu na planilha e grava em shop-links.json
    from openpyxl import load_workbook
    wb0 = load_workbook(XLSX); got = {}
    for ws0 in wb0.worksheets[1:]:
        head = [c.value for c in ws0[1]]
        if "Link afiliado" not in head: continue
        ki = head.index("Chave") if "Chave" in head else head.index("id NerdOut"); li = head.index("Link afiliado")
        for r in ws0.iter_rows(min_row=2, values_only=True):
            u = (r[li] or "").strip() if isinstance(r[li], str) else ""
            if u.startswith("https://") and ("shopee" in u or "shp.ee" in u): got[r[ki]] = u
    LINKS.write_text(json.dumps(got, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("importados", len(got), "links de afiliado"); sys.exit(0)
AFF = "18395271384"  # ID de afiliado da NerdOut (igual a src/lib/shop.ts)
def link(q, tag="planilha"):
    """link longo oficial de afiliado (an_redir) para a busca: já dá comissão, sem gerar no painel"""
    sub = _re.sub(r"[^a-z0-9]", "", tag.lower())[:40] or "geral"
    return ("https://s.shopee.com.br/an_redir?origin_link=" + urllib.parse.quote("https://shopee.com.br/search?keyword=" + urllib.parse.quote(q), safe="")
            + f"&affiliate_id={AFF}&sub_id=planilha-{sub}")
rows = []
for slug, prods in P.items():
    for prod, q, price, age, prio, note in prods:
        rows.append([NAME[slug], key(slug, prod), prod, f"R$ {price}", age, prio, note, q, link(q, slug)])

games = [i for i in CAT["items"] if i["kind"] == "game" and i.get("format") == "Jogo de tabuleiro"]
grows = [[g["title"], ", ".join(NAME.get(s, s) for s in g["interests"]), g.get("minAge", 0) or 0, f"jogo de tabuleiro {g['title']}", link(f"{g['title']} jogo de tabuleiro"), g["id"]] for g in games]
books = [i for i in CAT["items"] if i["kind"] == "book"]
brows = [[b["title"], b.get("creator") or "", "Português" if b.get("lang") == "pt" else "Inglês (procure tradução)", ", ".join(NAME.get(s, s) for s in b["interests"]), b.get("minAge", 0) or 0, f"{b['title']} {b.get('creator') or ''} livro".strip(), link(f"{b['title']} {(b.get('creator') or '').split(',')[0]} livro"), b["id"]] for b in books]
vg = [i for i in CAT["items"] if i["kind"] == "game" and i.get("format") == "Videogame"]
vrows = [[v["title"], ", ".join(NAME.get(s, s) for s in v["interests"]), v.get("classind") or v.get("minAge") or "", "Só mídia física/gift card oficial; nunca 'conta/chave' de terceiros", link(v["title"] + " jogo mídia física"), v["id"]] for v in vg]
acts = [i for i in CAT["items"] if i["kind"] == "activity" and i.get("cost") and not str(i["cost"]).startswith("R$ 0") or (i["kind"] == "activity" and "–" in str(i.get("cost", "")) and not str(i.get("cost")).startswith("R$ 0 se"))]
acts = [a for a in acts if a["kind"] == "activity"]
arows = [[a["title"], ", ".join(NAME.get(s, s) for s in a["interests"]), a.get("cost", ""), a.get("materials", "") or "(ver na atividade)", a["id"]] for a in acts]

old_links = json.loads(LINKS.read_text(encoding="utf-8")) if LINKS.exists() else {}
wb = Workbook()
H = PatternFill("solid", fgColor="8A02FC"); HF = Font(bold=True, color="FFFFFF")
def sheet(ws, head, data, widths):
    ws.append(head)
    for c in ws[1]: c.fill = H; c.font = HF; c.alignment = Alignment(vertical="center", wrap_text=True)
    for r in data: ws.append(r)
    for i, w in enumerate(widths, 1): ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = "A2"; ws.auto_filter.ref = ws.dimensions
    for col in range(1, len(head) + 1):
        if head[col - 1].startswith("Link"):
            for r in range(2, ws.max_row + 1):
                c = ws.cell(r, col); c.hyperlink = c.value; c.style = "Hyperlink"
ws = wb.active; ws.title = "Leia primeiro"
for line in [
    "PRODUTOS PARA LINK DE AFILIADO SHOPEE — NerdOut (12/12/2026)",
    "",
    f"Equipamento por kit: {len(rows)} produtos em {len(P)} kits (todos os kits têm pelo menos 2).",
    f"Jogos de tabuleiro do catálogo: {len(grows)} | Livros do catálogo: {len(brows)} | Videogames: {len(vrows)} | Atividades com custo: {len(arows)}",
    "",
    "COMO USAR",
    "0. JÁ ESTÁ VALENDO: todo produto e livro do site/app usa link de afiliado NerdOut (busca na Shopee + affiliate_id 18395271384 + sub_id origem-kit). Nada a fazer para ganhar comissão.",
    "1. A coluna 'Link de busca' já é link de afiliado (sub_id planilha-<kit>). Veja os cliques em Relatório de cliques, por sub_id (site-astronomia, app-xadrez...).",
    "2. OPCIONAL: para apontar um item a um anúncio específico (loja oficial, nota alta), cole o link do painel em 'Link afiliado' e rode: uv run --with openpyxl python app/scripts/afiliados-shopee.py --importar",
    "3. Preço = faixa ESTIMADA para orientar a escolha, não é cotação. Confira na hora.",
    "4. Prioridade 1 = o que mais ajuda a começar o hobby; 3 = acessório/opcional.",
    "",
    "REGRAS PARA MOSTRAR PARA TODAS AS IDADES (decisão do fundador: sem bloqueio 18+)",
    "• Para menores: não personalizar a vitrine pelo perfil/interesses (ECA Digital proíbe perfilamento comercial de menores) — mostrar a mesma lista fixa do kit para todos.",
    "• Sem urgência ('últimas unidades', contagem regressiva), sem pop-up, sem notificação de produto. Compra nunca é o botão principal.",
    "• 'Idade mín.' é segurança do produto (lâmina, ponta quente, ímã, química): esconder o item abaixo dessa idade ou mostrar 'peça a um adulto'.",
    "• Brinquedo/kit científico para menores: exigir selo INMETRO no anúncio. Capacete/proteção: exigir certificação.",
    "• Nada de compra dentro de jogo, chave/conta de terceiros, cartas falsificadas ou réplicas ilegais.",
    "• Atualizar a política de privacidade antes (link leva à Shopee com rastreamento). Não enviar dados da pessoa para a loja.",
    "• Isto não é parecer jurídico: valide com advogado antes de publicar para menores.",
]: ws.append([line])
ws.column_dimensions["A"].width = 150; ws["A1"].font = Font(bold=True, size=14)
sheet(wb.create_sheet("Equipamento por kit"), ["Kit", "Chave", "Produto", "Faixa de preço (estimada)", "Idade mín. (segurança)", "Prioridade", "Observação", "Termo de busca", "Link de busca", "Link afiliado"], [r + [old_links.get(r[1], "")] for r in rows], [26, 18, 46, 16, 12, 10, 36, 30, 40, 30])
sheet(wb.create_sheet("Jogos de tabuleiro"), ["Jogo", "Kits", "Idade (catálogo)", "Termo de busca", "Link de busca", "id NerdOut", "Link afiliado"], [r + [old_links.get(r[5], "")] for r in grows], [34, 30, 10, 36, 40, 22, 30])
sheet(wb.create_sheet("Livros"), ["Livro", "Autor", "Idioma", "Kits", "Idade (catálogo)", "Termo de busca", "Link de busca", "id NerdOut", "Link afiliado"], [r + [old_links.get(r[7], "")] for r in brows], [40, 26, 20, 30, 10, 40, 40, 22, 30])
sheet(wb.create_sheet("Videogames (cuidado)"), ["Jogo", "Kits", "Classificação", "Regra", "Link de busca", "id NerdOut", "Link afiliado"], [r + [""] for r in vrows], [34, 30, 12, 50, 40, 22, 30])
sheet(wb.create_sheet("Atividades com custo"), ["Atividade", "Kits", "Custo", "Materiais", "id NerdOut"], arows, [60, 30, 18, 50, 22])
nv = wb.create_sheet("Não vender")
for r in [["Tipo", "Qtd", "Por quê"], ["Filmes", sum(i["kind"] == "film" for i in CAT["items"]), "Streaming/cinema; Shopee não vende o filme (só DVD raro)"], ["Séries", sum(i["kind"] == "series" for i in CAT["items"]), "Streaming"],
          ["Vídeos", sum(i["kind"] == "video" for i in CAT["items"]), "YouTube grátis"], ["Podcasts", sum(i["kind"] == "podcast" for i in CAT["items"]), "Grátis"], ["Canais", sum(i["kind"] == "channel" for i in CAT["items"]), "Grátis"],
          ["Atividades R$ 0", sum(i["kind"] == "activity" and str(i.get("cost", "")).startswith("R$ 0") for i in CAT["items"]), "O diferencial é ser grátis: não colocar 'compre' nelas"]]: nv.append(r)
nv.column_dimensions["A"].width = 20; nv.column_dimensions["C"].width = 70
for c in nv[1]: c.fill = H; c.font = HF
out = ROOT / "09-produtos-afiliado-shopee.xlsx"; wb.save(out)
with open(ROOT / "09-produtos-afiliado-shopee.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.writer(f, delimiter=";"); w.writerow(["Kit", "slug", "Produto", "Faixa de preço (estimada)", "Idade mín.", "Prioridade", "Observação", "Termo de busca", "Link de busca"]); w.writerows(rows)
print(out, len(rows), "equip,", len(grows), "jogos,", len(brows), "livros,", len(vrows), "videogames,", len(arows), "atividades")

# ---- dados do site/app: vitrine fixa por kit (igual para todos; filtrada só pela idade mínima do produto) ----
shop = {"kits": {slug: [{"k": key(slug, p[0]), "n": p[0], "q": p[1], "p": p[2], "a": p[3], "o": p[4]} for p in sorted(prods, key=lambda x: x[4])] for slug, prods in P.items()},
        "items": {i["id"]: {"q": (f"{i['title']} jogo de tabuleiro" if i["kind"] == "game" else f"{i['title']} {(i.get('creator') or '').split(',')[0]} livro").strip(), "s": i["interests"][0]} for i in games + books}}
# materiais das atividades com custo (lista fechada MAT; a idade da atividade também vale)
def _acts():
    out = {}
    keys = sorted(MAT, key=len, reverse=True)
    for a in CAT["items"]:
        if a["kind"] != "activity" or not a.get("materials") or _re.match(r"^R\$ ?0( se|$)", str(a.get("cost", ""))): continue
        if _re.search(r"adulto|estilete|faca|fogo|solda|furadeira|álcool|lâmina", a["materials"].lower()) and (a.get("minAge") or 0) < 16: pass
        got = []
        for part in _re.split(r"[;,]", a["materials"]):
            t = part.strip().lower()
            if not t or _re.search(r"adulto|estilete|faca|fogo|solda|furadeira|álcool|lâmina|celular|app|internet|computador", t): continue
            k = next((k for k in keys if _re.search(r"(^|)" + _re.escape(k) + r"s?(|$)", t)), None)
            if k and MAT[k][0] not in [g["n"] for g in got]:
                n, q, age = MAT[k]; got.append({"n": n, "q": q, "a": max(age, a.get("minAge") or 0)})
        if got: out[a["id"]] = got[:4]
    return out
shop["acts"] = _acts()
# videogames com mídia física em console (Wikidata P400 + P437, ver scripts/shop-videogames-fisicos.json)
shop["items"].update(json.loads((ROOT / "app/scripts/shop-videogames-fisicos.json").read_text(encoding="utf-8")))
try:
    shop["items"].update(json.loads((ROOT / "app/src/data/shop-videogames.json").read_text(encoding="utf-8")))
except FileNotFoundError: pass
(ROOT / "app/src/data/shop.json").write_text(json.dumps(shop, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
if not LINKS.exists(): LINKS.write_text("{}\n", encoding="utf-8")
print("shop.json:", sum(len(v) for v in shop["kits"].values()), "produtos,", len(shop["items"]), "itens com compra;", len(old_links), "links de afiliado preenchidos")
