do $$ begin if to_regprocedure('public.nerdout_social(text,jsonb)') is null then raise exception 'FAIL: social interactions RPC missing';end if;end $$;
select 'PASS interactions RPC exists';
