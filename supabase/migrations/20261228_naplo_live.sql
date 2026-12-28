-- Journal in real time (Dec 28, Ádám: "jó lenne, ha minden valós időben történne"; "a Telegram értesítések is itt megjelenjenek … oldalt lehessen látni")
create table if not exists private.tg_log (id bigint generated always as identity primary key, at timestamptz not null default now(), kind text not null check (kind in ('own','channel')), body text not null);
-- every message our bot has sent, written by the server right after Telegram took it
create or replace function public.tg_log(token text, kind text, body text) returns void language plpgsql security definer set search_path to 'private' as $$
declare ok boolean; n bigint;
begin
  select c.value = tg_log.token into ok from private.config c where c.key='scan_token';
  if not coalesce(ok,false) then raise exception 'unauthorized'; end if;
  if tg_log.kind not in ('own','channel') or coalesce(length(tg_log.body),0) = 0 then return; end if;
  insert into private.tg_log(kind,body) values(tg_log.kind,left(tg_log.body,4200)) returning id into n;
  delete from private.tg_log t where t.id <= n - 1000;
end $$;
-- the small answer the open page asks for every second or two: account state, a mark that changes with the trades, and the messages after the last one it has
create or replace function public.naplo_live(token text, since bigint default 0) returns jsonb language plpgsql security definer set search_path to 'private' as $$
declare me text;
begin
  if not private.naplo_ok(token) then return '{"error":"login"}'; end if;
  select value into me from private.config where key='robot_login';
  return jsonb_build_object('sync', (select value::jsonb from private.config where key='naplo_sync'),
    'rev', (select count(*) || '|' || coalesce(max(updated)::text,'') || '|' || coalesce(me,'') from private.hand_trades where login::text = me),
    'msgs', coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'at',m.at,'kind',m.kind,'body',m.body) order by m.id) from (select * from private.tg_log t where t.id > coalesce(since,0) order by t.id desc limit 80) m),'[]'));
end $$;
revoke all on function public.tg_log(text,text,text), public.naplo_live(text,bigint) from public;
grant execute on function public.tg_log(text,text,text), public.naplo_live(text,bigint) to anon, authenticated, service_role;
