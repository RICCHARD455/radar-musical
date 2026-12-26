-- Avisos al celular. Se pega una sola vez en Supabase, en SQL Editor, y se toca Run.
create table if not exists public.avisos (
  id uuid primary key default gen_random_uuid(),
  extremo text not null unique check (length(extremo) < 1000 and extremo ~ '^https://(fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-zA-Z0-9_-]+\.notify\.windows\.com)/'),
  clave text not null check (length(clave) between 80 and 100),
  auth text not null check (length(auth) between 20 and 30),
  gustos jsonb not null default '{}' check (jsonb_typeof(gustos) = 'object' and length(gustos::text) < 6000),
  zona text not null default 'America/Argentina/Cordoba' check (length(zona) < 60),
  creado timestamptz not null default now(),
  ultimo timestamptz not null default now()
);
create table if not exists public.claves_push (id int primary key check (id = 1), publica text not null, privada text not null);

-- Nadie puede leer ni tocar estas tablas desde la página: solo el motor, con la llave secreta.
alter table public.avisos enable row level security;
alter table public.claves_push enable row level security;
revoke all on public.avisos, public.claves_push from anon, authenticated;
grant select, insert, update, delete on public.avisos, public.claves_push to service_role;

-- La página solo puede anotarse, cambiar sus gustos o darse de baja, y para eso necesita la dirección secreta de su propio celular.
create or replace function public.suscribir_avisos(p_extremo text, p_clave text, p_auth text, p_gustos jsonb, p_zona text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.avisos) >= 20000 and not exists (select 1 from public.avisos where extremo = p_extremo) then raise exception 'lleno'; end if;
  insert into public.avisos (extremo, clave, auth, gustos, zona) values (p_extremo, p_clave, p_auth, p_gustos, p_zona)
  on conflict (extremo) do update set clave = excluded.clave, auth = excluded.auth, gustos = excluded.gustos, zona = excluded.zona;
end $$;
create or replace function public.quitar_avisos(p_extremo text) returns void
language sql security definer set search_path = '' as $$ delete from public.avisos where extremo = p_extremo $$;
revoke all on function public.suscribir_avisos(text, text, text, jsonb, text), public.quitar_avisos(text) from public;
grant execute on function public.suscribir_avisos(text, text, text, jsonb, text), public.quitar_avisos(text) to anon, authenticated;
