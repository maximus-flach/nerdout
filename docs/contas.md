# Contas e sincronização (Supabase)

## Estado
- Projeto Supabase **NerdOut** (`rzelhrnqraeosbdhnwka`, us-east-1, plano gratuito).
- Login por e-mail e senha dentro do app (`/entrar/`), sem sair do NerdOut.
- Biblioteca, interesses e progresso sincronizam com a conta (tabela `nerdout_library`, uma linha por conta).
- Conflito entre aparelho e conta: a pessoa escolhe qual manter.
- Exclusão de conta pelo próprio app (`delete_my_account`, apaga em cascata).
- Contas só para 18+. Menores continuam usando o app sem conta, com backup no Perfil.

## Segurança verificada (`e2e/account_security.py`)
RLS ligado; cada conta só lê, grava, altera e exclui a própria linha; anônimo não lê nada nem exclui contas. A chave no código é a *publishable* (pública por design). Nenhuma chave secreta está no repositório. A senha do banco fica fora do repositório, criptografada pelo Windows (DPAPI) em `Documents/NerdOut-private`.

## Limitações conscientes
- **Confirmação de e-mail desligada**: o e-mail padrão do Supabase só envia para membros da equipe. Sem SMTP próprio, ligar a confirmação impediria qualquer cadastro.
- **Recuperação de senha** depende de SMTP próprio (ex.: Resend, gratuito até 3 mil e-mails/mês). Com SMTP: religar "Confirm email" e adicionar "Esqueci a senha".
- Projetos gratuitos do Supabase pausam após ~7 dias sem uso; basta reativar no painel.

## SQL aplicado
`supabase/001-library.sql`, `supabase/002-delete-account.sql`.

## Premium / Hotmart — não ativado
Falta: login do fundador na Hotmart (a sessão não estava ativa), cadastro do produto com dados fiscais/bancários do titular, e um endpoint de webhook (Supabase Edge Function) que valide o token Hotmart e grave a assinatura no servidor. Também falta construir os recursos pagos (trilhas personalizadas, mentor). Cobrar antes disso seria vender o que não existe.
