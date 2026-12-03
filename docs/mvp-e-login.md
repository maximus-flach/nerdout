# MVP: prioridades e plano de contas

## Corte de escopo
1. **Tenho 20 minutos** — maior utilidade imediata. Já há filtros por tempo e gratuidade; próximo incremento: tempo, materiais disponíveis e número de pessoas, sem exigir IA. Não prometer custo zero se precisa comprar materiais.
2. **Modo sem tela** — ficha limpa com materiais, passos e impressão. Baixo custo, favorece o objetivo do produto. Precisa de teste de impressão e acessibilidade antes de lançar.
3. **Guia que faz uma pergunta de retorno** — quando há dúvida, perguntar formato/objetivo em vez de aumentar o catálogo ou inventar relações. Prioridade depois da correção de relevância.
4. **Biblioteca que acompanha a pessoa** — primeiro restauração de backup validado, depois sincronização com conta opcional. Exportação já existe; restauração ainda não existe.

Adiar mapa visual, geolocalização, comunidades e curadoria pública. Trilhas, kit em família e desafios semanais entram depois do piloto e revisão de segurança. O piloto de sete dias mede ação, mas não equivale a uma trilha pronta.

## Contas: decisão recomendada
**Não exigir login para explorar, usar kits ou registrar localmente.** Oferecer `Proteger minha biblioteca / Usar em outro aparelho` somente quando existir sincronização real, recuperação e exclusão testadas.

### Razões para fazer
- Evitar perda de biblioteca ao trocar de aparelho ou limpar o navegador.
- Sincronizar celular e notebook.
- Recuperação de conta e backup independente do dispositivo.
- Viabilizar assinatura futura sem vincular progresso a um único navegador.

### Razões para não fazer agora
- Acrescenta atrito antes de demonstrar valor.
- Introduz dados pessoais, autenticação, envio de e-mails, suporte, abuso e custos operacionais.
- Exige definir titularidade e permissões para crianças e adolescentes; uma caixa de idade não verifica identidade nem consentimento.
- Login sozinho não sincroniza nada e não corrige recomendações ruins.
- Hospedagem estática precisa de serviço externo para Auth e dados. Não inserir chaves de serviço no cliente.

### Gatilhos para implementar
Pedidos reais de recuperação/múltiplos aparelhos no piloto, retorno recorrente com biblioteca acumulada, e capacidade operacional de manter privacidade e suporte. Não usar um número de cadastros como único gatilho.

## Arquitetura proposta (ainda não implementada)
Next.js PWA continua estático se possível. Supabase Auth + PostgreSQL é uma opção, não uma integração já existente; validar termos, custos atuais, região, transferência de dados, capacidade e política de e-mails antes de contratar.

- Adultos: entrada por Google e/ou e-mail verificado (link/código). Não manter senhas próprias do NerdOut.
- Menores: fluxo e permissões separados, revisados juridicamente antes de disponibilizar contas infantis. Não usar apenas login Google como comprovação de idade. Recomendações públicas continuam sem conta.
- Tabelas: `profiles`, `user_interests`, `user_topics`, `user_items`, `progress_events`, `sync_tombstones`; catalogo público separado dos registros pessoais.
- Todas as tabelas pessoais com `user_id`, RLS por usuário, testes explícitos de acesso cruzado. Chave de serviço só em função de servidor restrita.
- Tokens: PKCE, redirects permitidos explicitamente, expiração, revogação de sessões, proteção de dependências/CSP e contra XSS. Nunca logar tokens ou corpos de e-mail.
- Observabilidade: erros técnicos mínimos, sem conteúdo das perguntas nem histórico detalhado por padrão.

## Migração e conflitos
1. Preservar perfil visitante e oferecer importação explícita após autenticar.
2. Backup local antes de enviar; mostrar resumo e permitir cancelar.
3. Operações idempotentes com UUID para eventos; timestamps e versões por registro.
4. Não unir bibliotecas automaticamente em aparelho compartilhado.
5. Conclusão tem data; mudança explícita de estado pode desfazer conclusão. Exclusão exige tombstone para não ressuscitar em outro aparelho.
6. Logout remove credenciais e separa dados da conta do modo visitante. Offline mantém fila sem simular sincronização.
7. `Apagar dados locais` não significa `Excluir conta`; duas ações distintas e explicadas.

## Critérios de lançamento de login
Testar login/callback expirado, e-mail não entregue, recuperação, revogação, logout em aparelho compartilhado, duas abas, sincronização offline, conflitos, acesso cruzado, exportação, exclusão da conta, backups e restore. Validar a política de menores com profissional. Não ativar pagamento antes da exclusão e recuperação funcionarem.

## Limites deste documento
Plano técnico de produto, não parecer jurídico. Não foram criadas contas de usuário, contratados serviços ou implantado Supabase. O MVP continua local-first.
