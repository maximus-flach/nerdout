/** Documentos legais do NerdOut. Atualize VERSION ao mudar o texto (fica registrado no consentimento). */
export const LEGAL_VERSION = "2026-12-12.1-practice-media";
export const CONTACT = "maximusflach@gmail.com";
export const OPERATOR = "Maximus Flach (pessoa física, fundador do NerdOut)";

type Block = { h?: string; p?: string[]; li?: string[] };
export interface Doc { slug: string; title: string; intro: string; blocks: Block[] }

export const DOCS: Doc[] = [
  {
    slug: "privacidade", title: "Política de privacidade",
    intro: "Como o NerdOut trata seus dados pessoais, em linguagem direta, conforme a LGPD (Lei 13.709/2018).",
    blocks: [
      { h: "Quem é o responsável", p: [`Controlador: ${OPERATOR}. Contato e encarregado de dados: ${CONTACT}.`] },
      { h: "Sem conta (padrão)", p: ["Seu rascunho, suas preferências, sua biblioteca e seu progresso ficam no armazenamento local deste navegador enquanto você usa o NerdOut sem conta. Buscas abertas consultam provedores externos quando você as solicita."] },
      { h: "Com conta (opcional)", li: [
        "E-mail e senha (a senha é guardada com hash pelo Supabase; nós não a vemos).",
        "Faixa de idade, data e versão dos termos aceitos (prova do consentimento).",
        "Cópia privada da biblioteca, dos interesses, do progresso e das preferências concluídas, para sincronizar entre aparelhos. O rascunho fica no navegador. As preferências podem incluir faixa etária aproximada, estimativa opcional e datada de uso de redes sociais, satisfação, disponibilidade, objetivos, obstáculos, formatos, origem declarada, parâmetros UTM aceitos, fuso horário e jornada pessoal.",
      ], p: ["Base legal: consentimento (art. 7º, I) e execução do serviço que você pediu (art. 7º, V). Para menores, ver a seção abaixo."] },
      { h: "Sessões e missões pessoais privadas", p: ["Ao registrar uma prática, salvamos interesse, título, item opcional, origem timer/manual, início/fim, tempo ativo, fuso, data, avaliação e nota opcional, além de suas metas pessoais. O timer conta intervalos ativos e exclui pausas; não detecta atenção nem mede outros aplicativos. Registros manuais são autodeclarados. Esses dados ficam em IndexedDB, separados por identidade; com conta podem ser sincronizados privadamente quando o serviço estiver disponível. Não são enviados ao perfil público, amigos ou analytics.", "Fotos e vídeos que você anexa a uma prática ou atividade ficam apenas neste aparelho/navegador (IndexedDB) e não são enviados ao servidor, nem mesmo com conta: não sincronizam, não entram no backup e somem se você limpar os dados do navegador. Fotos são reduzidas e regravadas sem metadados (como localização). Eles são apagados ao excluir o registro, ao apagar os dados locais e ao excluir a conta.","Você pode editar e excluir registros, exportar/restaurar um backup privado na área Praticar e apagar os dados locais em Perfil. A exclusão é propagada com uma marca técnica para impedir que uma cópia antiga recrie o registro. A conta excluída remove também esses dados do banco. Backups e imagens já baixados ficam sob seu controle. O PNG omite notas e avaliações; interesses são incluídos somente quando escolhidos por você."] },
      { h: "Perfil e visitas ao quarto", p: [
        "Você pode escolher um nome de exibição, nome de usuário, biografia, tema, foto e visibilidade. Imagens enviadas são armazenadas no Supabase e exibidas conforme as regras da superfície em que você as usa.",
        "Visitas autorizadas ao quarto podem ser registradas e aparecer nas novidades da conta. Quem pode visitar pode ver lembranças e referências a itens concluídos que você expõe no quarto, mesmo que sua biblioteca tenha outra configuração de visibilidade. Revise sua opção de visita e remova da decoração o que quiser ocultar.",
      ] },
      { h: "Publicidade e medição", li: [
        "Não usamos analytics, pixels de anúncio nem rastreamento entre sites.",
        "Não vendemos nem compartilhamos dados para publicidade.",
        "Links de compra (Shopee): algumas páginas mostram produtos para começar um hobby e botões de compra de livros e jogos. Esses links podem ser de afiliado — o NerdOut pode receber uma comissão da loja se você comprar, sem custo extra para você. Ao clicar, você vai para o site da Shopee, que passa a tratar seus dados pela política dela. O NerdOut não envia à loja seu nome, conta, interesses, idade nem histórico, e não sabe o que você comprou.",
        "A lista de produtos é a mesma para todos em cada kit (não é personalizada pelo seu perfil). Produtos com idade mínima de uso acima da sua faixa não aparecem.",
        "Não pedimos telefone, CPF, endereço ou data de nascimento completa. A faixa de uso de redes sociais é autodeclarada. A duração estimada de itens concluídos vem do catálogo. O NerdOut só contabiliza os intervalos ativos do timer que você iniciou ou o tempo informado manualmente; não detecta atenção, habilidade nem tempo em outros aplicativos.",
      ] },
      { h: "Crianças e adolescentes", p: [
        "O NerdOut é usado por pessoas a partir de 11 anos. Tratamos dados de crianças e adolescentes no seu melhor interesse (LGPD art. 14 e Lei 15.211/2025 — ECA Digital).",
        "Contas de menores de 13 anos só são criadas com consentimento declarado de pai, mãe ou responsável. Entre 13 e 17 anos, pedimos que o responsável esteja ciente. Conteúdos sem classificação indicativa e canais do YouTube não revisados ficam ocultos para menores de 18.",
        "A autorização abaixo é uma declaração no formulário, não verificação da identidade ou da responsabilidade parental. Esse mecanismo ainda precisa de revisão e reforço antes de uma divulgação ampla para crianças. Se você é responsável e quer acessar ou apagar os dados de um menor, escreva para o contato acima.",
      ] },
      { h: "Operadores e terceiros", li: [
        "Supabase (contas e banco de dados; servidores nos EUA). Há transferência internacional; as garantias contratuais aplicáveis e sua adequação às regras da ANPD ainda precisam ser formalmente revisadas pelo responsável.",
        "Vercel hospeda o site. As requisições ao site podem incluir endereço IP e outros dados técnicos de acesso.",
        "Shopee: destino dos links de compra. Só recebe dados quando você clica e abre o site/app dela.",
        "Imagens e buscas vêm diretamente de Wikipedia/Wikimedia, Wikidata, Open Library, Apple (Livros/Podcasts) e YouTube (miniaturas). Ao exibir essas imagens, seu navegador se conecta a esses serviços, que recebem seu IP.",
        "O guia com IA baixa um modelo de linguagem do Hugging Face e roda no seu aparelho; o texto que você digita no guia não é enviado a nós.",
      ] },
      { h: "Seus direitos", p: ["Você pode acessar, corrigir, exportar (Perfil → backup) e apagar seus dados. A conta pode ser excluída a qualquer momento em Entrar → Excluir conta, o que apaga também a biblioteca sincronizada. Dúvidas ou pedidos: " + CONTACT + ". Você também pode reclamar à ANPD."] },
      { h: "Retenção e segurança", p: ["Mantemos os dados da conta enquanto ela existir. Cada conta só acessa a própria linha no banco (Row Level Security), e o tráfego é cifrado (HTTPS). Nenhum sistema é 100% seguro; se houver incidente relevante, avisaremos os afetados e a ANPD."] },
    ],
  },
  {
    slug: "termos", title: "Termos de uso",
    intro: "Regras para usar o NerdOut. Ao criar uma conta você concorda com elas.",
    blocks: [
      { h: "O serviço", p: ["O NerdOut recomenda livros, filmes, séries, jogos, vídeos, podcasts e atividades fora da tela. É um projeto em fase beta, gratuito, oferecido como está; pode mudar ou sair do ar."] },
      { h: "Conteúdo de terceiros", p: ["Títulos, capas e links pertencem aos seus autores e plataformas. O NerdOut não hospeda esses conteúdos e não garante que continuem disponíveis. Ao abrir um link você passa a seguir as regras daquele site."] },
      { h: "Links de compra", p: ["O NerdOut participa do programa de afiliados da Shopee: alguns links de produtos, livros e jogos podem gerar comissão para o NerdOut, sem custo extra para quem compra. A venda, o preço, a entrega, a troca e a garantia são de responsabilidade da Shopee e do vendedor. Faixas de preço mostradas são estimativas e podem mudar. Menores de idade devem comprar com um responsável."] },
      { h: "Atividades práticas", p: ["As atividades mão na massa são sugestões gerais. Use bom senso, equipamento de proteção e supervisão de um adulto quando houver ferramentas, calor, água, altura ou eletricidade. Você é responsável por como realiza cada atividade."] },
      { h: "Conta", li: [
        "Use um e-mail seu e uma senha só sua; você responde pelo que acontece na sua conta.",
        "Menores de 13 anos precisam de autorização do responsável; entre 13 e 17, o responsável deve estar ciente.",
        "Podemos suspender contas usadas para abuso, fraude ou ataques ao serviço.",
      ] },
      { h: "Recomendações", p: ["Recomendações são feitas por curadoria e por um modelo de IA que só escolhe e explica itens reais do catálogo; elas podem errar. Não exibimos avaliações, notas ou depoimentos inventados, e não há recomendações patrocinadas. Se algum dia houver, virão identificadas como patrocínio."] },
      { h: "Responsabilidade", p: ["Nada nestes termos limita direitos garantidos pelo Código de Defesa do Consumidor. Lei aplicável: brasileira. Foro: o do domicílio do usuário consumidor."] },
      { h: "Contato", p: [`${OPERATOR} — ${CONTACT}.`] },
    ],
  },
  {
    slug: "cookies", title: "Política de cookies e armazenamento",
    intro: "O NerdOut não usa cookies de rastreamento nem de publicidade.",
    blocks: [
      { h: "O que guardamos no seu navegador", li: [
        "nerdout:v1 — seus interesses, biblioteca e progresso (essencial; é o próprio app).",
        "nerdout:auth — sessão da conta, se você entrar (essencial para manter o login).",
        "nerdout:aviso — lembra que você já viu o aviso de armazenamento.",
        "Cache do app (service worker) e do modelo de IA do guia — para funcionar offline e mais rápido.",
      ] },
      { h: "Por que não pedimos 'aceitar cookies'", p: ["Tudo acima é estritamente necessário para o serviço que você pediu; não há cookies opcionais para aceitar ou recusar. Se um dia adicionarmos medição de uso, ela só será ligada com sua escolha explícita."] },
      { h: "Sites de terceiros", p: ["Imagens de Wikipedia, Apple, Open Library e YouTube são carregadas diretamente desses serviços. Não incorporamos players nem iframes. Ao abrir um link externo, valem os cookies daquele site.", "Links de compra da Shopee podem conter um código de afiliado do NerdOut. Ao abrir, a Shopee pode gravar cookies dela para registrar a indicação; o NerdOut não grava cookies para isso."] },
      { h: "Como apagar", p: ["Perfil → Apagar meus dados, ou limpe os dados do site nas configurações do navegador."] },
    ],
  },
  {
    slug: "reembolso", title: "Política de reembolso",
    intro: "O NerdOut é gratuito: nada é vendido no app e nenhum dado de pagamento é pedido.",
    blocks: [
      { h: "Não há o que reembolsar", p: ["Como não existe cobrança, não existe reembolso a pedir. Se você vir uma cobrança em nome do NerdOut, ela não partiu de nós: avise pelo contato abaixo."] },
      { h: "Contato", p: [CONTACT] },
    ],
  },
  {
    slug: "acessibilidade", title: "Acessibilidade",
    intro: "Queremos que o NerdOut funcione para todo mundo (Lei 13.146/2015 — LBI, e WCAG 2.1 nível AA como referência).",
    blocks: [
      { h: "O que já fazemos", li: [
        "Navegação completa por teclado e link “Pular para o conteúdo”.",
        "Foco visível, alvos de toque de no mínimo 44 px e contraste de texto AA.",
        "Texto alternativo nas capas; capas substitutas são identificadas como “não é a capa oficial”.",
        "A faixa da entrada e a animação contínua da tocha têm controles de reprodução e pausa. O site respeita a preferência de reduzir movimento do sistema em suas transições e nas animações contempladas pelo tema.",
        "Layout para celular, tablet e computador, com zoom do navegador permitido.",
      ] },
      { h: "Limitações conhecidas", li: ["Descrições de algumas capas vêm das fontes originais e podem ser genéricas.", "Links externos levam a sites cuja acessibilidade não controlamos."] },
      { h: "Encontrou uma barreira?", p: [`Escreva para ${CONTACT}. Respondemos e corrigimos o quanto antes.`] },
    ],
  },
  {
    slug: "sobre", title: "Sobre e créditos",
    intro: "Quem faz o NerdOut e de onde vêm imagens e dados.",
    blocks: [
      { h: "Responsável", p: [`${OPERATOR}. Contato: ${CONTACT}. Projeto independente em fase beta, sem CNPJ.`] },
      { h: "Imagens", li: [
        "Capas de livros, podcasts e filmes: Apple Books/Podcasts, Open Library e Wikipedia, exibidas para identificar a obra (uso informativo). Os direitos pertencem aos respectivos titulares.",
        "Fotos da Wikimedia Commons seguem as licenças indicadas na página de cada arquivo (crédito exibido no detalhe do item).",
        "Miniaturas do YouTube são fornecidas pela própria plataforma.",
        "Arte substituta é marcada como “não é a capa oficial”.",
        "Titulares que quiserem remover uma imagem: " + CONTACT + ".",
      ] },
      { h: "Dados", p: ["Wikidata (CC0), Wikipedia (CC BY-SA), Open Library, catálogos públicos da Apple e do YouTube."] },
    ],
  },
];
export const getDoc = (slug: string) => DOCS.find((d) => d.slug === slug);
