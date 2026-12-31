begin;
do $$ begin
  if has_table_privilege('authenticated','public.caderno','DELETE,TRUNCATE,TRIGGER,REFERENCES')
    or has_table_privilege('anon','public.caderno','SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
    or has_function_privilege('anon','public.sincronizar(uuid,jsonb)','EXECUTE')
    then raise exception 'Permissões indevidas no caderno'; end if;
end $$;
insert into auth.users(id) values ('aabbccdd-0000-4000-8000-000000000001'),('aabbccdd-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','aabbccdd-0000-4000-8000-000000000001',true);
select public.sincronizar(auth.uid(), '[{"tabela":"dias","chave":"d","dados":{"atualizado_em":"2026-01-02T01:00:00Z","meta_min":45}}]');
select public.sincronizar(auth.uid(), '[{"tabela":"dias","chave":"d","dados":{"atualizado_em":"2026-01-01T01:00:00Z","meta_min":15}}]');
do $$ begin
  if (select dados->>'meta_min' from public.caderno) is distinct from '45' then raise exception 'Sobrescrita'; end if;
end $$;
select set_config('request.jwt.claim.sub','aabbccdd-0000-4000-8000-000000000002',true);
do $$ begin
  if exists(select 1 from public.caderno) then raise exception 'Leitura indevida'; end if;
  update public.caderno set chave='outra';
  if found then raise exception 'Alteração indevida'; end if;
  begin
    perform public.sincronizar('aabbccdd-0000-4000-8000-000000000001','[]');
    raise exception 'Troca de identidade';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
