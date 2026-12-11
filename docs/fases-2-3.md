# Fases 2 e 3 — Prática, evolução e relatórios (sem Premium)

## Escopo aprovado e entrega local

Implementação no **website**, preservando as seis abas, o catálogo, a biblioteca, os estados antigos e o quarto existente. Não há cobrança, assinatura, entitlement, paywall, analytics novo, chat ou intervenções nativas. O port do quarto/mobile continua em outra fase e depende de aprovação do site.

### Fase 2

- `/praticar/`: entrada por Home, Fazer, Perfil e detalhe do conteúdo, incluindo identificação do item via deep link.
- Timer com duração escolhida, início, pausa, retomada, encerramento/revisão e confirmação explícita. Relógio usa timestamps persistidos, não decrementos de setInterval. Aba fechada não perde o início; pausas não contam. Limite de segurança de 12 horas por registro. Tempo ativo não comprova atenção.
- Modo imersão com Fullscreen API quando disponível, saída por Esc e controles sempre presentes. Sem permissão/suporte, continua no modo normal.
- Registro manual com data real/não futura, duração de 1 a 720 min, interesse e nota privada opcional. Editar um registro o reclassifica como autodeclarado.
- Uma sessão possui **um interesse principal**, evitando duplicar seus minutos em vários interesses.
- Sessões confirmadas alimentam histórico, minutos por interesse, calendário semana/mês/ano e missões pessoais. Encerrar o relógio não conclui o conteúdo nem concede XP. Cancelar não registra prática.
- Missões pessoais de hoje/7 dias/30 dias com metas em minutos, sessões ou dias distintos. Progresso derivado das sessões confirmadas; exclusão/edição recalcula os resultados. Não há incremento acumulativo que duplique um reenvio.
- A jornada pessoal existente também lê os dias de sessões confirmadas, sem duplicar dia já contado por conclusão. Missões em dupla, piloto e trilha continuam disponíveis; não foram removidos prematuramente.
- Celebração curta de registro e estado visual de missão concluída; sem punição por intervalo e sem economia/XP novos. A tocha/rank antigos continuam com seu contrato de conclusões. Integrar recompensas e quarto é Fase 4.

### Fase 3 (somente dados e relatórios)

- Relatório semanal, mensal e anual em `/wrapped/#pratica`, com períodos de calendário corretos, navegação temporal e filtro por interesse.
- Minutos de timer e autodeclarados identificados separadamente. Estimativas do catálogo permanecem na retrospectiva antiga, não entram em minutos de prática.
- Comparação com uma janela anterior de igual tamanho, com aviso de cobertura parcial; ausência de registros não vira prova de zero prática nem percentual inventado.
- Recibo do tempo disponível usa o baseline opcional datado, preservando intervalos e limites abertos, com equivalência em sessões de 30 min. É cenário, não uso medido nem tempo recuperado.
- PNG do período com valores e fontes. Notas, avaliações, títulos privados e baseline não entram. Interesses ocultos por padrão; a pessoa pode escolher os incluídos. Nada é publicado automaticamente.
- Retrospectiva antiga mensal/anual preservada, com opção de omitir universos no PNG.

## Persistência, sincronização e privacidade

- IndexedDB `nerdout-practice-v1`, store `events`, namespace de convidado/conta e UUIDs estáveis. Histórico separado do JSON compacto da biblioteca: normalizers legados não apagam as sessões novas.
- Outbox persistida com retry na reconexão, sincronização automática/contextual e botão de retry. Falhas não descartam registros locais.
- Sincronização por evento, versão temporal e CAS local; reconhecimento canônico usa comparação estável de JSON, independente da ordem das chaves JSONB. Consulta remota paginada.
- RPC recebe dono explícito `p_owner`, que precisa ser igual a `auth.uid()`. Impede que troca de token durante um envio grave dados de uma conta na outra.
- Notas/estado de edição são reiniciados ao trocar a identidade da tela. BroadcastChannel atualiza outras abas.
- Exclusão usa tombstone sanitizada: nota, avaliação, título original e item são removidos; marcador técnico evita recriação por uma cópia anterior. Dados de conta têm cascade no banco.
- Reset do aparelho limpa IndexedDB além do estado antigo. Exclusão de conta remove a cópia local daquela identidade. Backup/export/import privado tem checagem de dono e validação antes de gravar.
- Política de privacidade atualizada e versionada. Sem fotos de prática e sem novos rastreadores.

## Migração e gate de publicação

`supabase/017-practice.sql` cria tabela privada `nerdout_practice_events` e RPC `nerdout_practice_put(text,jsonb,uuid)`. A tabela usa RLS e permite SELECT só ao dono; escrita direta por authenticated/anon é recusada. RPC valida forma, limites, data/fuso, revisão e dono; retorna o registro canônico. Há instrução de rollback após exportação.

**Esta sessão não aplicou a migração em produção, não fez deploy/push e não usou contas reais para homologar cloud.** Não confundir teste local com migração instalada. Antes da publicação:

1. Inspecionar schema real e a existência de migrações já aplicadas; fazer backup consistente e revisão/aceite da migração.
2. Aplicar a migração autorizada em staging/produção e ler de volta tabela, políticas e corpo da função.
3. Homologar dois usuários reais, dois dispositivos, offline/retry, exclusão, concorrência e leitura canônica. Fixtures interceptadas não substituem essa prova.
4. Revisão visual do fundador; só então publicação. Mobile e recompensas/quarto novos ficam fora deste pacote.

## Verificações executáveis

```bash
npx tsc --noEmit
npm run lint
node --test e2e/practice.test.mjs e2e/phases-0-1.test.mjs e2e/rank.test.mjs
npm run build
# Servir out/ em http://127.0.0.1:4183 antes das suites de navegador:
uv run --python 3.11 --with playwright python e2e/practice.py
uv run --python 3.11 --with playwright python e2e/practice_sync.py
uv run --python 3.11 --with playwright python e2e/phases_0_1.py http://127.0.0.1:4183
# PGlite instalado somente no scratch, sem alterar dependências do produto:
PGLITE_ROOT=C:/Users/User/AppData/Local/hermes/cache/scratch/nerdout-db-tests node e2e/practice-db.mjs
```

- Testes de domínio: relógio, pausa, confirmação, cancelamento, validação de datas/durações/timestamps, idempotência, tombstone, agregações, missões, meses/ano bissexto/janeiro, intervalo autodeclarado e chaves de interesse não confiáveis.
- PostgreSQL isolado: migração, RLS, anônimo, escrita direta negada, reenvio, revisão antiga, tombstone sem nota, troca de dono/token, entrada inválida, cascade e rollback.
- Navegador local: 390 e 1366 px, sessão e retomada após reload, manual, missão, PNG real, privacidade do conteúdo desenhado, edição, exclusão e reset local. Screenshots e PNGs em `C:/Users/User/AppData/Local/hermes/cache/scratch/nerdout-practice-qa/`.
- Protocolo Supabase interceptado: offline/outbox, reconhecimento JSON com chaves reordenadas, retry sem duplicação, segundo contexto/dispositivo, isolamento A/B e logout. **Não é teste live-cloud.**
- Regressão Fases 0/1: 390/768/1366, rascunho/onboarding/idade/5min/jornada/importação/janeiro/fuso/troca de conta.

### Nota de build

Este repositório originalmente usava Tailwind somente via `@tailwindcss/turbopack`. Um build `--webpack` puro compilava, mas não gerava utilities. O teste visual encontrou isso; não aceite somente compilação como prova.

O caminho alternativo agora é **`npm run build:webpack`**, que usa `scripts/build-webpack.mjs`, ativa `NERDOUT_WEBPACK_BUILD=1` e configura `@tailwindcss/postcss` (4.3.3) apenas nesse caminho. Ele preserva o pipeline de CSS do Next, gera Tailwind e executa flatten-segments. O build final e as suites de navegador passaram por esse caminho, com estilos e exportação verificados. O comando original `npm run build` e o loader Turbopack foram preservados; neste Windows a criação de junction do Transformers voltou a falhar intermitentemente com acesso negado. Não foi feita alteração de permissões do sistema.

Uma execução da regressão antiga atingiu o timeout de 5 segundos em “Carregando…” após navegação; a repetição completa passou em todas as larguras. Os testes de prática e sincronização interceptada também passaram sobre o export final.
