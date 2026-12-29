-- Borrar la cuenta desde la app: lo exigen App Store y Google Play. Se pega en Supabase, en SQL Editor, y se toca Run. Se puede correr más de una vez.
-- Cada persona solo puede borrar la suya. Sus datos se van con ella, por el "on delete cascade" de tabla.sql.
create or replace function public.borrar_mi_cuenta() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'sin sesión'; end if;
  delete from auth.users where id = (select auth.uid());
end $$;
revoke all on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.borrar_mi_cuenta() to authenticated;
