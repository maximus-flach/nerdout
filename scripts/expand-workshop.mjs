import fs from 'node:fs/promises';
const file = new URL('../src/data/catalog.json', import.meta.url);
const d = JSON.parse(await fs.readFile(file, 'utf8'));
const themes = [
 ['educacao','Educação',11,'Explore como pessoas aprendem e como tornar uma explicação mais acessível.','Educação, pedagogia, escola, didática, aprendizagem',['psicologia','debate','escrita-criativa'],[['educacao','Educação'],['paulo-freire','Paulo Freire'],['aprendizagem','Aprendizagem']]],
 ['psicanalise','Psicanálise',16,'Conheça a história, os conceitos e os debates da psicanálise como campo de estudo. Não é terapia ou diagnóstico.','Psicanálise, Freud, história das ideias, interpretação, teoria',['psicologia','filosofia','literatura-brasileira'],[['psicanalise','Psicanálise'],['sigmund-freud','Sigmund Freud']]],
 ['cartografia','Cartografia',11,'Descubra como mapas representam o espaço, o que deixam de fora e como fazer um mapa para outra pessoa.','Cartografia, mapas, escala, legenda, orientação',['geopolitica','viagens','matematica'],[['cartografia','Cartografia']]],
 ['encadernacao','Encadernação',11,'Transforme folhas em pequenos livros, cadernos e portfólios.','Encadernação, livro artesanal, papel, dobradura',['origami','escrita-criativa','design-grafico'],[['encadernacao','Encadernação']]],
 ['ceramica','Cerâmica',11,'Experimente forma, volume e textura com projetos de modelagem a frio.','Cerâmica, argila, modelagem, escultura',['modelismo','pintura','arqueologia'],[['ceramica','Cerâmica']]],
];
const rows = `educacao|historia|Criar uma explicação em três quadros|20|Papel; lápis|Escolha um conceito escolar e desenhe uma pergunta, um exemplo e uma resposta. Mostre os quadros a alguém e pergunte o que ficou menos claro.
educacao|jogo|Montar um dominó de perguntas e respostas|30|Papel; lápis|Dobre e destaque fichas. Escreva uma pergunta de um lado e a resposta de outra ficha do outro. Teste se o jogo fecha em círculo.
educacao|observacao|Reescrever instruções em linguagem simples|15|Papel; lápis|Escolha um aviso público sem dados pessoais. Troque termos difíceis por verbos diretos. Confira se alguém entende a tarefa na primeira leitura.
educacao|experimento|Comparar duas formas de revisar o mesmo conteúdo|25|Papel; relógio|Leia um texto curto e divida-o em duas partes. Resuma uma e crie perguntas para a outra. No dia seguinte, veja o que consegue lembrar de cada parte.
educacao|colaboracao|Fazer uma mini-oficina de cinco minutos|20|Papel; objetos comuns|Ensine uma habilidade simples que você já domina. Convide outra pessoa a demonstrar o que entendeu. Ajuste uma instrução para a próxima vez.
educacao|jogo|Criar um bingo de vocabulário|20|Papel; lápis|Monte uma cartela com nove conceitos. Leia as definições, não os nomes. Valide cada resposta usando as anotações.
psicanalise|historia|Montar uma linha do tempo da psicanálise|25|Papel; duas leituras públicas|Escolha quatro datas de textos ou acontecimentos. Anote a fonte ao lado de cada data e separe fatos históricos de interpretações posteriores.
psicanalise|leitura|Separar tese, exemplo e evidência em um texto|20|Texto introdutório impresso; lápis|Marque com símbolos diferentes o que o texto afirma, o exemplo usado e a evidência oferecida. Escreva uma pergunta sobre o que ficou sem prova.
psicanalise|criacao|Comparar duas leituras de uma cena fictícia|25|Papel; trecho de ficção|Descreva primeiro só o que acontece na cena. Escreva duas interpretações possíveis, sem atribuir diagnósticos a personagens ou a pessoas reais.
psicanalise|leitura|Criar um glossário histórico com fontes|20|Papel; duas fontes introdutórias|Escolha três conceitos e anote como cada fonte os define. Marque as diferenças em vez de tratar uma definição como consenso.
psicanalise|colaboracao|Debater os limites de uma interpretação de ficção|30|Trecho de conto; papel|Em dupla, cite frases do conto para sustentar uma interpretação e uma objeção. Termine separando o que o texto diz do que vocês inferiram.
cartografia|criacao|Desenhar um mapa de um cômodo em escala|25|Papel quadriculado; régua|Use um quadrado para cada passo. Desenhe paredes e objetos e crie uma legenda. Compare a planta com o espaço real.
cartografia|observacao|Recriar um mapa do caminho sem endereço pessoal|20|Papel; lápis|Desenhe um percurso entre dois pontos de um parque conhecido. Marque referências, bifurcações e o ponto de chegada. Não registre endereços pessoais.
cartografia|jogo|Criar um mapa do tesouro à base de coordenadas|20|Papel quadriculado; lápis|Numere linhas e colunas. Esconda um desenho em uma célula e escreva pistas por coordenadas. Troque os mapas com alguém.
cartografia|experimento|Representar o mesmo caminho em duas escalas|25|Régua; papel|Desenhe um trajeto fictício com duas escalas diferentes. Compare quais detalhes somem no mapa menor e quais ainda ajudam a orientar.
encadernacao|criacao|Dobrar um minilivro sanfona|15|Papel; lápis|Dobre uma folha em oito painéis alternados. Numere as páginas e faça uma narrativa que possa ser vista inteira ao abrir o livro.
encadernacao|criacao|Montar um caderno com capa reaproveitada|25|Papel; envelope usado; barbante|Dobre quatro folhas juntas. Envolva a parte de fora com o envelope aberto e passe o barbante pela dobra, sem perfurar o papel.
encadernacao|experimento|Comparar capas finas e grossas|20|Papelão fino; papel; folhas usadas|Faça duas capas dobradas e compare como protegem um conjunto de folhas. Anote qual abre melhor e qual resiste mais ao manuseio.
encadernacao|criacao|Fazer um portfólio em formato de envelope|20|Papel; elástico|Dobre as laterais de uma folha grande para criar abas. Use o elástico para fechar e classifique seus desenhos por tema no interior.
ceramica|criacao|Modelar um recipiente de beliscão|25|Massinha ou argila de secagem ao ar|Abra uma cavidade com o polegar e gire a peça enquanto aperta levemente as bordas. Use apenas como objeto decorativo, sem forno ou contato com alimentos.
ceramica|experimento|Criar uma biblioteca de texturas|20|Massinha; folhas; tecido|Faça placas pequenas e pressione uma textura em cada uma. Identifique o objeto usado e compare as marcas lado a lado.
ceramica|criacao|Criar um relevo inspirado em uma paisagem|25|Massinha; base de papelão|Monte três alturas sobre a base. Observe como a sombra varia quando você muda a direção da luz ambiente.
ceramica|observacao|Desenhar o perfil de um vaso|15|Vaso decorativo; lápis; papel|Desenhe apenas a silhueta e faça uma segunda versão com a boca mais larga. Compare como muda a aparência do objeto.
astronomia|observacao|Fazer um calendário da Lua|15|Papel; lápis|Registre o formato e o horário da Lua por três noites. Marque noites nubladas sem preencher lacunas com suposições. Nunca olhe para o Sol.
paleontologia|experimento|Simular impressões fósseis na massinha|20|Massinha; folhas secas; concha limpa|Pressione dois objetos separadamente. Peça a alguém para identificar qual deixou cada marca e compare os detalhes preservados.
geologia|experimento|Comparar sedimentação em um pote|20|Pote plástico com tampa; água; areia limpa|Agite o pote fechado e deixe repousar. Observe a ordem das camadas e desenhe o que realmente se depositou primeiro.
matematica|jogo|Inventar um jogo de estimativas|15|Papel; lápis; objetos de casa|Cada pessoa estima quantos objetos cabem em um recipiente. Conte juntos e aponte qual método aproximou mais do total.
xadrez|jogo|Montar um desafio de finais só com peões|20|Tabuleiro ou papel quadriculado|Coloque dois peões de cada lado e intercambie as posições iniciais. Descubra como o primeiro movimento muda quem chega primeiro.
origami|experimento|Comparar três dobras do mesmo papel|20|Três folhas usadas|Faça uma sanfona, um rolo e uma dobra em V. Compare quanto cada estrutura mantém sua forma, sem adicionar cola.
origami|criacao|Dobrar um envelope sem cola|15|Uma folha usada|Dobre as laterais para dentro, crie uma aba inferior e encaixe a aba de cima. Ajuste até caber uma pequena nota.
fotografia|observacao|Montar uma exposição sem câmera|20|Papel; lápis|Recorte mentalmente três cenas com uma moldura feita pelas mãos. Desenhe as composições e compare como o enquadramento muda a história.
desenho|observacao|Desenhar um objeto por suas sombras|15|Papel; lápis; um objeto|Posicione o objeto perto de uma luz indireta. Desenhe primeiro só as manchas claras e escuras, depois compare com o contorno.
culinaria|experimento|Comparar aromas sem cozinhar|15|Ervas conhecidas da cozinha; papel|Com ingredientes que você já usa, compare aromas e anote palavras para descrevê-los. Não prove alimentos se houver restrição ou dúvida sobre alergia.
jardinagem|observacao|Mapear a luz de uma janela|15|Papel; lápis|Em três momentos do dia, desenhe onde a luz bate. Use o mapa para escolher um local de observação de plantas.
observacao-aves|observacao|Comparar silhuetas de aves à distância|20|Papel; lápis|Observe de um local seguro. Desenhe formas de cauda, bico e asa sem tentar identificar a espécie à força, nem tocar ou alimentar os animais.
design-grafico|criacao|Redesenhar uma placa de biblioteca|20|Papel; lápis|Escolha uma mensagem curta e proponha dois arranjos. Compare qual se entende melhor à distância.
literatura-brasileira|colaboracao|Organizar uma roda de leitura de um parágrafo|25|Um trecho escolhido; papel|Cada pessoa lê em voz alta um parágrafo e comenta uma palavra. Separem interpretação pessoal de fatos que aparecem no trecho.
musica-rap|criacao|Escrever quatro versos em uma batida de palmas|15|Papel; lápis|Marque quatro batidas e escreva uma linha por sequência. Leia em voz alta e ajuste as sílabas que ficam fora do ritmo.
viagens|observacao|Planejar um passeio a pé sem usar localização|25|Mapa público; papel|Escolha três pontos públicos acessíveis e escreva horários, pausas e uma alternativa coberta para chuva.
lego|criacao|Montar a mesma forma em três alturas|20|Peças de montar comuns|Construa três versões de um arco ou torre. Compare as bases e documente o que torna cada versão mais estável.
debate|colaboracao|Defender dois lados de uma pergunta simples|20|Papel; lápis|Escolha uma questão sem exposição pessoal. Resuma um argumento de cada lado com suas próprias palavras antes de escolher uma posição.
escrita-criativa|criacao|Reescrever uma cena mudando o narrador|20|Papel; lápis|Escreva seis frases pela perspectiva de uma pessoa. Troque o narrador e marque o que a segunda versão não poderia saber.
idiomas|jogo|Criar cartões ilustrados de objetos da casa|15|Papel; lápis|Desenhe seis objetos e escreva o nome no idioma que está aprendendo do outro lado. Misture os cartões e revise amanhã.
cinema|criacao|Transformar uma cena em storyboard de seis quadros|25|Papel; lápis|Desenhe seis planos sem diálogo. Altere a distância do enquadramento em dois deles e veja como muda o que o leitor percebe.
arquitetura|criacao|Dobrar estruturas de papel para uma maquete|25|Papel; régua|Faça uma coluna, uma viga dobrada e uma parede plissada. Compare as três usando apenas folhas como carga.`;
const blank = () => Object.fromEntries(['channel','video','book','film','series','game','podcast','activity','read'].map(k=>[k,[]]));
for (const [slug,name,minAge,why,kw,related,readings] of themes) {
  let t=d.interests.find(x=>x.slug===slug);
  if (!t) {t={slug,name,minAge,why,kw,category:['educacao','psicanalise'].includes(slug)?'Humanidades':'Artes e ofícios',related,sections:blank()};d.interests.push(t);}
  for (const [key,title] of readings) {
    const id=`read-${slug}-${key}`;
    if (!d.items.some(x=>x.id===id)) d.items.push({id,kind:'read',title,format:'Leitura',creator:'Wikipédia em português',description:`Leitura introdutória no kit ${name}.`,url:`https://pt.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(' ','_'))}`,image:'art/book.svg',imageLabel:'Ilustração NerdOut',lang:'pt',minAge,source:'Wikipédia',interests:[slug]});
    if(!t.sections.read.includes(id)) t.sections.read.push(id);
  }
}
const ord={};
for(const line of rows.split('\n')) {
 const [slug,style,title,duration,materials,description]=line.split('|');
 const t=d.interests.find(x=>x.slug===slug); if(!t) throw Error(slug);
 const id=`act-oficina-${slug}-${ord[slug]=(ord[slug]??0)+1}`;
 const previous=d.items.findIndex(x=>x.id===id);
 if (previous>=0) d.items.splice(previous,1);
 d.items.push({id,kind:'activity',format:'Mão na massa',title,creator:'NerdOut',cost:/massinha|argila|peças de montar/i.test(materials)?'R$ 0–20 (estimado)':'R$ 0 se já tiver os materiais',duration:`${duration} min`,description,materials,activityStyle:style,image:'art/activity.svg',url:null,lang:'pt',minAge:t.minAge,source:'Curadoria NerdOut',interests:[slug],imageLabel:'Ilustração NerdOut'});
 if(!t.sections.activity.includes(id)) t.sections.activity.push(id);
}
for(const [id,url,game] of [ ['wd-q56298056','https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/382310/669bd5d9c8d2469a776d81011670f2889fac86b0/header.jpg',382310], ['wd-q20538681','https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/370360/header.jpg',370360] ]) {
 Object.assign(d.items.find(x=>x.id===id),{image:url,imageLabel:'Arte da página oficial na Steam',imageCredit:`https://store.steampowered.com/app/${game}/`});
}
await fs.writeFile(file,JSON.stringify(d));
console.log({topics:d.interests.length,items:d.items.length,newActivities:Object.values(ord).reduce((s,n)=>s+n,0),activities:d.items.filter(it=>it.kind==='activity').length});
