-- Publica só dezenas completas. Sem filtro, e sem acesso individual aos registros.
create schema if not exists bateponto_privado;
revoke all on schema bateponto_privado from public, anon, authenticated;
grant usage on schema bateponto_privado to anon, authenticated;
create function bateponto_privado.contas_com_estudo()
returns bigint language sql stable security definer set search_path = '' as $$
  select count(distinct dono)/10*10 from public.caderno
  where tabela='sessoes' and dados->>'apagado_em' is null
    and jsonb_typeof(dados->'minutos')='number' and dados->'minutos' > '0'::jsonb;
$$;
revoke all on function bateponto_privado.contas_com_estudo() from public;
grant execute on function bateponto_privado.contas_com_estudo() to anon, authenticated;

create function public.contas_com_estudo()
returns bigint language sql stable security invoker set search_path = '' as $$
  select bateponto_privado.contas_com_estudo();
$$;
revoke all on function public.contas_com_estudo() from public;
grant execute on function public.contas_com_estudo() to anon, authenticated;
