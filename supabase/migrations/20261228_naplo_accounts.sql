-- trades of an earlier account are marked, so a new exam starts with clean limits
create or replace function public.naplo_data(token text) returns jsonb language plpgsql security definer set search_path to 'private' as $$
declare me text;
begin
  if not private.naplo_ok(token) then return '{"error":"login"}'; end if;
  select value into me from private.config where key='robot_login';
  return jsonb_build_object(
    'trades', coalesce((select jsonb_agg(data || jsonb_build_object('id',id::text,'src',src) || case when login::text is distinct from me then '{"old":true}'::jsonb else '{}'::jsonb end order by data->>'open') from private.hand_trades),'[]'),
    'notes', coalesce((select jsonb_object_agg(id::text,data) from private.hand_notes),'{}'),
    'sync', (select value::jsonb from private.config where key='naplo_sync'));
end $$;
create or replace function public.prop_state(token text, mark text default null) returns jsonb language plpgsql security definer set search_path to 'private' as $$
declare ok boolean; me text;
begin
  select value = token into ok from private.config where key='scan_token';
  if not coalesce(ok,false) then raise exception 'unauthorized'; end if;
  if mark is not null then insert into private.config(key,value) values('prop_sent',left(mark,200)) on conflict(key) do update set value=excluded.value; end if;
  select value into me from private.config where key='robot_login';
  return jsonb_build_object(
    'trades', coalesce((select jsonb_agg(data || jsonb_build_object('id',id::text) || case when login::text is distinct from me then '{"old":true}'::jsonb else '{}'::jsonb end) from private.hand_trades where not (data ? 'close') or (data->>'close')::timestamptz > now() - interval '45 days'),'[]'),
    'set', (select data from private.hand_notes where id=0),
    'sync', (select value::jsonb from private.config where key='naplo_sync'),
    'sent', (select value from private.config where key='prop_sent'));
end $$;
