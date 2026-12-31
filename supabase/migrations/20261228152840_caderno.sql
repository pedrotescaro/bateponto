-- Uma linha por item, inclusive depois de excluído. O aparelho continua sendo
-- a fonte da interface. A chave de cada linha inclui a identidade da sessão.
create table public.caderno (
  dono uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tabela text not null check (tabela in ('perfil','dias','sessoes','blocos','subtarefas','topicos','lembretes','lembrete_vezes','cartas')),
  chave text not null check (length(chave) between 1 and 2048),
  dados jsonb not null check (jsonb_typeof(dados) = 'object' and dados ? 'atualizado_em'),
  primary key (dono, tabela, chave)
);
alter table public.caderno enable row level security;
-- Também remove os privilégios automáticos de projetos com grants legados.
revoke all on public.caderno from anon, authenticated, public;
grant select, insert, update on public.caderno to authenticated;
create policy meus_itens on public.caderno for all to authenticated
  using (dono = (select auth.uid())) with check (dono = (select auth.uid()));

create function public.sincronizar(conta uuid, itens jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null or conta is distinct from auth.uid() then
    raise exception 'Sessão inválida' using errcode = '42501';
  end if;
  insert into public.caderno as antigo (dono,tabela,chave,dados)
    select auth.uid(), x.tabela, x.chave, x.dados
    from jsonb_to_recordset(itens) as x(tabela text,chave text,dados jsonb)
    order by x.tabela,x.chave
    on conflict(dono,tabela,chave) do update set dados = excluded.dados
      where (excluded.dados->>'atualizado_em')::timestamptz > (antigo.dados->>'atualizado_em')::timestamptz;
  return (select coalesce(jsonb_agg(jsonb_build_object('tabela',tabela,'chave',chave,'dados',dados)), '[]'::jsonb)
          from public.caderno where dono=auth.uid());
end $$;
revoke all on function public.sincronizar(uuid,jsonb) from public, anon;
grant execute on function public.sincronizar(uuid,jsonb) to authenticated;
