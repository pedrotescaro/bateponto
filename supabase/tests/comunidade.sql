begin;
set local role anon;
select set_config('teste.antes',public.contas_com_estudo()::text,true);
reset role;
do $$
declare u uuid; antes bigint;
begin
  select public.contas_com_estudo() into antes;
  for i in 1..10 loop
    u:=gen_random_uuid();
    insert into auth.users(id) values(u);
    insert into public.caderno(dono,tabela,chave,dados)
      select u,'sessoes',k::text,jsonb_build_object('minutos',30,'atualizado_em',now()) from generate_series(1,2) k;
  end loop;
  if public.contas_com_estudo() <> antes+10 then raise exception 'Contou sessões no lugar de usuários'; end if;
end $$;
set local role anon;
do $$ begin
  if public.contas_com_estudo() <> current_setting('teste.antes')::bigint+10 then raise exception 'Agregado anônimo incorreto'; end if;
end $$;
rollback;
