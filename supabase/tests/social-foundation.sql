-- RED: a base social deve existir e não abrir a tabela privada da biblioteca.
do $$ begin
 if to_regprocedure('public.nerdout_profile_save(jsonb)') is null then
  raise exception 'FAIL: profile_save não existe';
 end if;
 if to_regprocedure('public.nerdout_profile_get(text)') is null then
  raise exception 'FAIL: profile_get não existe';
 end if;
 if has_table_privilege('anon','public.nerdout_library','select') then
  raise exception 'FAIL: biblioteca privada exposta';
 end if;
end $$;
select 'PASS: social RPCs exist, private library remains protected' as result;
