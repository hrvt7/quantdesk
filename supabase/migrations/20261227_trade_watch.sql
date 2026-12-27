-- Live trade watch: which hand trades were already reported in the private chat (applied Dec 27, 2026)
create or replace function public.watch_seen(token text, mark text default null) returns text language plpgsql security definer set search_path to 'private' as $$
declare ok boolean;
begin
  select value = token into ok from private.config where key='scan_token';
  if not coalesce(ok,false) then raise exception 'unauthorized'; end if;
  if mark is not null then insert into private.config(key,value) values('watch_seen',left(mark,900)) on conflict(key) do update set value=excluded.value; end if;
  return (select value from private.config where key='watch_seen');
end $$;
revoke all on function public.watch_seen(text,text) from public; grant execute on function public.watch_seen(text,text) to anon, authenticated, service_role;
