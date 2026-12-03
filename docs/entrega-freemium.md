# Estado de entrega — escopo freemium

## Entregue e exercitado
- Filtros combinados de tempo e materiais, além dos filtros existentes de gratuidade/tipo.
- Ficha de atividade imprimível com instruções, custos e materiais disponíveis no catálogo.
- Restauração de backup local com limite de tamanho, validação estrutural, confirmação e descarte de conteúdo externo arbitrário. Backup atual deve ser exportado antes de substituir; os itens externos não são restaurados nesta primeira versão.
- Pergunta explícita de formato no guia semântico.
- Mapa de conexões editoriais (lista navegável, não visualização avançada).
- Sequências introdutórias de primeiros passos, baseadas no catálogo e filtro etário, sem alegar planejamento generativo de 30 dias.
- Página de proposta Free/Premium com preços sugeridos. Sem checkout e sem cobrança.
- Entrada de navegação `Entrar / proteger minha biblioteca`, com estado de indisponibilidade honesto. NÃO autentica usuários ainda.

## Bloqueadores externos
Nenhuma configuração Supabase/Hotmart foi encontrada no ambiente desta execução. Não foi aberta conta de terceiro nem criado cadastro de vendedor.

Para ativar contas reais: projeto Supabase do fundador (URL e chave pública publishable/anon), acesso administrativo concedido pelo fundador para configurar Auth, redirects exatos do Pages, SMTP, RLS, exclusão, recuperação e sincronização. Nunca colocar service_role ou segredo de provedor no frontend. Começar por beta adulto de contas; revisar permissões de menores antes de expandir. Uma chave pública não dispensa RLS ou teste de acesso cruzado.

Para ativar Premium: produto e checkout Hotmart pertencentes ao fundador, preço confirmado, endpoint backend para webhooks assinados, armazenamento de assinatura e eventos idempotentes. Verificação de pagamento deve ocorrer no servidor; não aceitar localStorage, parâmetro de URL ou resposta do checkout como autorização. Tratar reembolso, chargeback, cancelamento e expiração. Não cobrar por recursos ainda ausentes.

## Fora desta entrega
Comunidade (requer moderação), mentor generativo livre, mapa avançado, trilhas Premium individuais de 30 dias, limite de cinco recomendações contabilizado no servidor, cobrança, login e sincronização reais. Recomendações 'ilimitadas' não são uma promessa operacional aprovada. O beta segue sem anúncios.

## Modelo comercial
Free: descoberta útil, biblioteca e primeiros passos. Premium proposto: R$29,90 mensal ou R$239,90 anual; ambos ainda sem venda. A página distingue recursos existentes de intenções futuras. Usar métricas de ação fora do app, não tempo de sessão.
