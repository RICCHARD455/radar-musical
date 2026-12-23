create table public.datos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  clave text not null check (clave in ('pref', 'lista', 'listas', 'oidas')),
  valor text not null check (octet_length(valor) < 2000000),
  actualizado timestamptz not null default now(),
  primary key (user_id, clave)
);
alter table public.datos enable row level security;
revoke all on public.datos from anon, authenticated;
grant select, insert, update, delete on public.datos to authenticated;
create policy "cada uno lo suyo" on public.datos for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
