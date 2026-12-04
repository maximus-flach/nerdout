# Reset, experiência visual e disciplina

## Reset
O defeito original apagava onboardedAt enquanto a rota permanecia em Perfil. A navegação escondia-se sempre que onboardedAt faltava. Agora o reset volta ao início, limpa o aviso de conclusão e desliga a sessão deste aparelho antes de limpar dados. A biblioteca remota é preservada e não é recuperada sem novo login. A confirmação explica o escopo.

Testes determinísticos cobrem sem conta, com conta, servidor de login offline e leitura remota atrasada. Não se confunde reset de aparelho com exclusão da conta.

## Conta
Entrada visível no onboarding e no topo da home; mostra estado real de sessão. A sincronização compara estados normalizados independentemente da ordem de chaves jsonb. A cópia local tem marcador de proprietário; outra conta não recebe os dados automaticamente. Bibliotecas antigas sem esse marcador continuam com a ambiguidade de origem do estado legado.

## Experiência
Fundo grafite, superfícies ameixa e painéis creme com tinta escura, mantendo roxo como identidade e cores reais das capas. Mapa com nós ilustrados, conexões editoriais e troca de foco navegável; kit com composição de capas e primeiros passos visuais. Redução de movimento respeitada.

## Disciplina
Tocha SVG roxa e breve animação de conclusão. Conta dias locais únicos com registro feito; começar ou salvar não contam. Patentes cumulativas, sem penalidade por pausa. Desfazer remove o registro e recalcula. É autorrelato, não prova de execução fora do app.

Recruta: 0; Cadete: 3; Soldado: 7; Cabo: 14; Sargento: 30; Tenente: 60; Capitão: 100; Major: 180; Coronel: 270; General: 365 dias.

## Comercial
Retirados preços e divisão Free/Premium da experiência ativa. A antiga rota de planos apenas informa gratuidade; documentos históricos ficam preservados.

## Verificação
TypeScript, ESLint, build estático; testes rank, reset, experience, sync_identity, conta real, fechamento, regressão geral, acessibilidade axe e dispositivos. Mocks de falha e atraso são explicitamente testes; não são respostas de produção.
