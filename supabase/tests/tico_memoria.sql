begin;
select set_config('teste.a',gen_random_uuid()::text,true), set_config('teste.b',gen_random_uuid()::text,true);
insert into auth.users(id) values (current_setting('teste.a')::uuid),(current_setting('teste.b')::uuid);
set local role authenticated;
select set_config('request.jwt.claim.sub',current_setting('teste.a'),true);
do $$
declare resposta jsonb;
begin
perform public.sincronizar_tico(auth.uid(),'{}','[{"chave":"ia","valor":true},{"chave":"123","valor":[{"mensagem":"Teste"}]}]');
resposta:=public.sincronizar_tico(auth.uid(),'{}','[]');
if jsonb_array_length(resposta) <> 2 or not resposta @> '[{"chave":"ia","valor":true},{"chave":"123","valor":[{"mensagem":"Teste"}]}]' then raise exception 'leitura'; end if;
perform public.sincronizar_tico(auth.uid(),'{"123":1,"ia":1}','[{"chave":"ia","valor":false},{"chave":"123","valor":null}]');
resposta:=public.sincronizar_tico(auth.uid(),'{"123":1,"ia":1}','[{"chave":"ia","valor":true},{"chave":"123","valor":[1]}]');
if not resposta @> '[{"chave":"ia","valor":false},{"chave":"123","valor":null}]' then raise exception 'offline'; end if;
end $$;
select set_config('request.jwt.claim.sub',current_setting('teste.b'),true);
do $$ begin
if has_function_privilege('anon','public.sincronizar_tico(uuid,jsonb,jsonb)','execute') then raise exception 'anon'; end if;
if exists(select 1 from public.tico_memoria) then raise exception 'vazamento'; end if;
begin
perform public.sincronizar_tico(current_setting('teste.a')::uuid,'{}','[]');
raise exception 'acesso incorreto';
exception when insufficient_privilege then null;
end;
end $$;
select 'ok' as teste, has_function_privilege('anon','public.sincronizar_tico(uuid,jsonb,jsonb)','execute') as anonimo;
rollback;
