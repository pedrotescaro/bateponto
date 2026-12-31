create table public.tico_memoria (
  dono uuid not null references auth.users(id) on delete cascade,
  chave text not null check (chave = 'ia' or chave ~ '^[1-9][0-9]{0,14}$'),
  versao bigint not null default 1 check (versao > 0),
  alterado timestamptz not null default now(),
  valor jsonb,
  primary key (dono, chave),
  constraint tico_formato check (case when chave = 'ia' then valor is not null and jsonb_typeof(valor) = 'boolean'
    else valor is null or jsonb_typeof(valor) = 'array' end)
);
alter table public.tico_memoria enable row level security;
revoke all on public.tico_memoria from public, anon, authenticated;
grant select, insert, update on public.tico_memoria to authenticated;
create policy tico_da_conta on public.tico_memoria for all to authenticated
using (dono = (select auth.uid())) with check (dono = (select auth.uid()));

-- Só devolve alterações desconhecidas pelo aparelho. Uma exclusão remove o conteúdo
-- e conserva apenas a chave para bloquear cópias antigas que voltarem da fila offline.
create function public.sincronizar_tico(conta uuid, conhecidas jsonb, mudancas jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null or conta is distinct from auth.uid() then
    raise exception 'Sessão inválida' using errcode = '42501';
  end if;
  insert into public.tico_memoria as anterior (dono, chave, valor)
    select conta, m.chave, m.valor
    from jsonb_to_recordset(mudancas) as m(chave text, valor jsonb)
    order by m.chave
    on conflict (dono, chave) do update
      set valor = excluded.valor, versao = anterior.versao + 1, alterado = clock_timestamp()
      where anterior.valor is not null and (
        excluded.valor is null or
        (anterior.chave = 'ia' and excluded.valor = 'false'::jsonb) or
        anterior.versao = (conhecidas ->> anterior.chave)::bigint
      ) and anterior.valor is distinct from excluded.valor;
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'chave', t.chave, 'valor', t.valor, 'versao', t.versao,
    'quando', floor(extract(epoch from t.alterado) * 1000)::bigint
  )), '[]'::jsonb) from public.tico_memoria t
    where t.dono = conta and (t.versao is distinct from (conhecidas ->> t.chave)::bigint
      or exists(select 1 from jsonb_array_elements(mudancas) m where m->>'chave' = t.chave)));
end $$;
revoke all on function public.sincronizar_tico(uuid,jsonb,jsonb) from public, anon;
grant execute on function public.sincronizar_tico(uuid,jsonb,jsonb) to authenticated;
