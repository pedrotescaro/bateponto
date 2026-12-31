begin;
insert into auth.users(id) values ('aabbccdd-0000-4000-8000-000000000001');
set local role service_role;
do $$ declare u uuid='aabbccdd-0000-4000-8000-000000000001'; begin
  if not public.reservar_tico(u,1) or public.reservar_tico(u,1) then raise exception 'Cota não aplicada'; end if;
  if has_function_privilege('authenticated','public.reservar_tico(uuid,integer)','EXECUTE')
    or has_function_privilege('anon','public.reservar_tico(uuid,integer)','EXECUTE')
    or has_table_privilege('authenticated','public.uso_tico','SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
    then raise exception 'Cota exposta'; end if;
end $$;
rollback;
