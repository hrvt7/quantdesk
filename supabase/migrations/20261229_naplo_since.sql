-- The journal's messages start with the account it shows: what was sent about an earlier account stays stored, but is not listed (Ádám, Dec 29).
create or replace function private.robot_since() returns trigger language plpgsql set search_path to 'private' as $f$
begin
  if new.value is distinct from old.value then
    insert into private.config(key,value) values('robot_since', now()::text) on conflict(key) do update set value=excluded.value;
  end if;
  return new;
end $f$;
drop trigger if exists robot_since on private.config;
create trigger robot_since after update on private.config for each row when (new.key='robot_login') execute function private.robot_since();

create or replace function public.naplo_live(token text, since bigint default 0) returns jsonb language plpgsql security definer set search_path to 'private' as $function$
declare me text; frm timestamptz;
begin
  if not private.naplo_ok(token) then return '{"error":"login"}'; end if;
  select value into me from private.config where key='robot_login';
  -- the first trade of the account may be older than the switch
  frm := least((select value::timestamptz from private.config where key='robot_since'), (select min((data->>'open')::timestamptz) from private.hand_trades where login::text = me));
  return jsonb_build_object('sync', (select value::jsonb from private.config where key='naplo_sync'),
    'rev', (select count(*) || '|' || coalesce(max(updated)::text,'') || '|' || coalesce(me,'') from private.hand_trades where login::text = me),
    'msgs', coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'at',m.at,'kind',m.kind,'body',m.body) order by m.id) from (select * from private.tg_log t where t.id > coalesce(since,0) and (frm is null or t.at >= frm) order by t.id desc limit 80) m),'[]'));
end $function$;
