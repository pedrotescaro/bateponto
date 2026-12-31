create table public.uso_tico (
  dono uuid not null references auth.users(id) on delete cascade,
  dia date not null, total int not null,
  primary key(dono,dia)
);
alter table public.uso_tico enable row level security;
revoke all on public.uso_tico from public, anon, authenticated, service_role;
grant select, insert, update on public.uso_tico to service_role;
create function public.reservar_tico(conta uuid, limite int)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if limite is null or limite<1 then return false; end if;
  insert into public.uso_tico as u values(conta,(now() at time zone 'UTC')::date,1)
    on conflict(dono,dia) do update set total=u.total+1 where u.total<limite;
  return found;
end $$;
revoke all on function public.reservar_tico(uuid,int) from public,anon,authenticated;
grant execute on function public.reservar_tico(uuid,int) to service_role;
