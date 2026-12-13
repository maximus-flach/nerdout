-- Endurecimento (auditoria de 13/12/2026).
-- 1) nerdout_library: o cliente só precisa de SELECT/INSERT/UPDATE/DELETE (com RLS). TRUNCATE ignora RLS e
--    TRIGGER/REFERENCES não são usados: revogados.
-- 2) nerdout_social_category(uuid) revelava a faixa de idade (adulto/adolescente/criança) de qualquer conta a quem
--    soubesse o id. Só as funções SECURITY DEFINER do servidor a usam: revogada de anon/authenticated.
begin;
revoke truncate, trigger, references on public.nerdout_library from anon, authenticated;
revoke execute on function public.nerdout_social_category(uuid) from public, anon, authenticated;
commit;
select 'hardening ready' as result;
