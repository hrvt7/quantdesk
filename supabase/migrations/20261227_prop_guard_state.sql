-- Exam guard: what the minute scan needs to warn in the private chat (applied Dec 27, 2026). The settings live in private.hand_notes, id 0.
create or replace function public.prop_state(token text, mark text default null) returns jsonb language plpgsql security definer set search_path to 'private' as $$
declare ok boolean;
begin
  select value = token into ok from private.config where key='scan_token';
  if not coalesce(ok,false) then raise exception 'unauthorized'; end if;
  if mark is not null then insert into private.config(key,value) values('prop_sent',left(mark,200)) on conflict(key) do update set value=excluded.value; end if;
  return jsonb_build_object(
    'trades', coalesce((select jsonb_agg(data || jsonb_build_object('id',id::text)) from private.hand_trades where not (data ? 'close') or (data->>'close')::timestamptz > now() - interval '45 days'),'[]'),
    'set', (select data from private.hand_notes where id=0),
    'sync', (select value::jsonb from private.config where key='naplo_sync'),
    'sent', (select value from private.config where key='prop_sent'));
end $$;
