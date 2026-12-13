# Fases 4, 5 e 6

Estado: código local nos dois clientes (site e app), commits sem push. As migrações 019, 020 e 020b **não foram
aplicadas em produção**. Sem elas, o site e o app continuam funcionando: o visitante só não vê peças de prática e as
chamadas de comunidade novas retornam erro (a tela de sugestões some).

## Fase 4 — gamificação ligada à prática (quarto)

- `src/lib/rewards.ts`: marcos por interesse calculados das sessões **confirmadas** (sem excluídas, canceladas ou de
  0 s): 1ª prática, 5 sessões, 5 horas, 10 dias diferentes. Sem XP novo. Reenvio/edição da mesma sessão não gera
  marco de novo (`newRewards`).
- A peça reaproveita o objeto temático do interesse (`interestObject`: Futebol → bola). Por isso o catálogo de 177
  modelos não cresceu. O ref da peça é `pr:<interesse>:<marco>`.
- Celebração curta ao confirmar a sessão: `RewardBurst` no site e `ui/Rewards.tsx` no app. Ela tem botão "Ver no quarto".
- Quarto: no editor, a aba "O que eu fiz" mostra os marcos de prática. Ao tocar na peça aparece o motivo ("1 sessão
  confirmada em Futebol"). Cada peça conquistada ganha a opção "Visitantes veem: Peça e motivo / Só a peça / Ninguém"
  (`h` no layout).
- Servidor (019): `nerdout_room` remove do layout a peça com h=1 e o ref da peça com h=2 **antes** de responder ao
  visitante. Ele só confirma marcos de prática dos refs colocados e visíveis. O "done" do visitante fica limitado ao
  que já é público na biblioteca (formatos compartilhados, sem itens ocultos) ou colocado visível. Isso corrige o P0
  do diagnóstico: antes, o quarto público revelava todos os concluídos.
- App: o quarto aprofundado do site foi portado (modelos `r3dModels`, editor com busca, filtros, desfazer/refazer,
  estilos prontos, texturas, limite de 80). `Room3D.native` usa `{ phone: true }`. As miniaturas do catálogo no app são
  o ícone sobre a cor da peça (economia de GPU), não o modelo renderizado.

Gates:
- Pelé → bola continua (`e2e/room-rewards.test.mjs`, `e2e/room_rewards.py`, `e2e/room3d.py`).
- Novo marco de prática gera uma recompensa definida e celebrada uma vez.
- Objeto público não revela dado oculto: `e2e/room-rewards-db.mjs` (PGlite) confere peça escondida, motivo escondido,
  marco falso, item oculto, minutos e títulos de prática.
- Quartos antigos continuam intactos: `sanitize` não muda layout antigo, e posições/ids/refs são preservados ao editar.

## Fase 5 — comunidade por afinidade

- `nerdout_community(op,args)` (020):
  - `affinity`: até 8 pessoas, sem rolagem infinita. A explicação mostra os interesses em comum e até 3 conteúdos que os
    dois concluíram e que a outra pessoa compartilha publicamente.
  - `affinity_dismiss` / `affinity_reset`: "agora não" e "mostrar ocultados".
  - `connections`: constelação de quem você segue ou quem te segue, com os interesses em comum.
  - `quest_invite_theme`: missão em dupla com tema.
- Segurança: a sugestão proativa só aparece **dentro da mesma faixa** (adulto↔adulto, adolescente↔adolescente,
  criança↔criança). Faixa desconhecida não recebe nem aparece. Só entram perfis públicos com "aparecer na busca"
  ligado. Bloqueio vale nos dois sentidos. O aviso "pessoas parecidas" das notificações (015) passou a seguir a mesma
  regra. A busca por @ e o seguir continuam como antes.
- Missão temática: o tema precisa estar no perfil dos dois. Vale concluído do tema (catálogo) + prática confirmada do
  tema dentro do prazo. A dupla vê só a contagem. A medalha do quarto conta missões temáticas (`nerdout_quests_won`).
- Os perfis guardam o **nome** do interesse. `nerdout_interests` faz o mapa nome→slug, e `020b` copia os interesses do
  catálogo para `nerdout_social_catalog`. Para gerar de novo: `node scripts/social-catalog-interests.mjs`.
- **Chat não foi feito.** Ele exige uma decisão separada, proteção de menores e um plano de operação de moderação.

Gates:
- Afinidade, faixa, bloqueio, "agora não", tema exigido, contagem temática e aviso por faixa:
  `e2e/community-db.mjs` (PGlite).
- Interface com provedor interceptado: `e2e/community_ui.py` (site 390/1366) e `e2e/community_mobile.py` (web do Expo).
- **Pendente:** teste com usuários reais e afinidade real depois de aplicar 020, no mesmo modelo de
  `e2e_quests_live.py` (2 contas temporárias, limpeza no final).

## Fase 6 — provas nativas (spike)

O que foi feito e onde está:
- O código está em `mobile/spikes/native-android/` e **não entra no app de produção** (`tsconfig`/eslint ignoram
  `spikes/`, e o autolinking só lê `modules/`).
- `prepare.py` monta `C:/NOSpike` com o pacote `br.com.nerdout.spike` ("NerdOut Spike"), que instala ao lado do app
  real.
- Módulo Expo nativo (Kotlin):
  - `usageToday`: tempo de tela de hoje via `UsageStatsManager`, somente com "Acesso ao uso" concedido. Sem a
    permissão, retorna `null` e nada é medido.
  - `PracticeWidget`: widget com a chama, os minutos de hoje e o botão Praticar (`nerdout://praticar`).
  - `GuardService`: serviço de acessibilidade que só lê o pacote do evento de troca de janela, sem ler a tela. Quando
    um app escolhido passa do limite do dia, abre a tela "Pausa." com atalho para praticar.
  - Modo degradado: se o acesso ao uso for negado ou revogado, a pausa só age com o limite "sempre". Com o serviço
    desligado, nada acontece.

Revisão de política. São pontos a confirmar antes de qualquer envio à loja; **não** estão aprovados:
- **Acesso ao uso** (`PACKAGE_USAGE_STATS`): é uma permissão especial concedida pela própria pessoa. É preciso
  declarar no Data safety e justificar o uso de bem-estar digital. Os nomes dos apps são lidos via `<queries>`
  (launcher), sem `QUERY_ALL_PACKAGES`.
- **Acessibilidade**: a política do Google Play exige divulgação proeminente, consentimento e a declaração de API de
  acessibilidade no Play Console. Usar o serviço fora do papel de ferramenta de acessibilidade tem alto risco de
  rejeição. Alternativa mais segura para produção: só aviso (notificação) quando o limite passa, sem acessibilidade.
- **Menores**: é autocontrole, não controle parental. Nada sai do aparelho. Para 11–17 é preciso revisar o ECA Digital
  e a LGPD antes de ligar.
- **iOS**: não feito. Exige Mac/Xcode, a entitlement Family Controls da Apple (DeviceActivity/ManagedSettings) e
  WidgetKit em Swift. Nada disso dá para provar neste Windows.
- O site **não** simula bloqueio nem mede tempo de tela.

Resultados do emulador: `releases/spike-fase6/RELATORIO.md`. Foram 12 provas que passaram: autorização, tempo de uso real, pausa com limite e sem limite, revogação, widget com dados e atalho. Esse teste encontrou e corrigiu na 1.0.6 o fechamento do app ao abrir o Perfil no APK release (R8 removia o construtor do GLView). Um emulador não prova o comportamento em um
celular físico (bateria, OEM que mata serviço, Android Go). O próximo passo é testar em um aparelho real antes de
prometer qualquer recurso.
