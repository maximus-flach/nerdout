# QA adicional — robustez do MVP

## Falhas encontradas e corrigidas
- **Alta / estado:** JSON válido com `items`, `interests` ou `log` nulos derrubava a home (`Cannot convert undefined or null to object`).
- **Alta / estado:** tipos inesperados (por exemplo `log: {}`) derrubavam estatísticas (`log.filter is not a function`).

A leitura do perfil agora normaliza tipos, valida a faixa etária e descarta entradas estruturais inválidas, preservando campos reconhecidos. Sem faixa válida, o onboarding não é tratado como concluído.

## Execuções reais
- `e2e/resilience.py`: JSON inválido, campos nulos, tipos incorretos, escrita local bloqueada por quota e download de modelo abortado. Todos passaram depois da correção.
- `e2e/test.py`: 39/39 verificações gerais passaram localmente após a correção.
- `e2e/devices.py`: oito páginas por seis tamanhos simulados; sem overflow, navegação incorreta, alvos pequenos detectados ou erros JS nessa execução.
- TypeScript, ESLint e build estático passaram.

## Limites e pendências
- Armazenamento bloqueado permite usar o app em memória, mas NÃO garante persistência depois de fechar/recarregar. Precisa de aviso persistente ao usuário antes de considerar o armazenamento resiliente completo.
- A normalização impede as duas falhas reproduzidas; não constitui validação de um importador público de backup.
- APIs externas podem falhar/limitar tráfego; testes dependentes delas não são prova de disponibilidade contínua.
- Aparelhos físicos, Safari/iOS, leitor de tela, teste de carga, pentest, inspeção individual das 1.469 capas e revisão jurídica não foram feitos nesta rodada.
- Não confundir sucesso de script com avaliação de usuários reais.

## Reproduzir
Servir `out/` por HTTP, depois executar os scripts com `uv run --with playwright python e2e/<arquivo>.py <URL>`. O teste de falha de modelo aborta apenas os pedidos na sessão descartável do navegador, sem alterar serviços externos.
