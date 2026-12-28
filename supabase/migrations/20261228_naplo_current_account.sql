-- the journal shows the current account only (Ádám, Dec 28); trades of earlier accounts stay stored, by login
create or replace function public.naplo_data(token text) returns jsonb language plpgsql security definer set search_path to 'private' as $$
declare me text;
begin
  if not private.naplo_ok(token) then return '{"error":"login"}'; end if;
  select value into me from private.config where key='robot_login';
  return jsonb_build_object(
    'trades', coalesce((select jsonb_agg(data || jsonb_build_object('id',id::text,'src',src) order by data->>'open') from private.hand_trades where login::text = me),'[]'),
    'notes', coalesce((select jsonb_object_agg(n.id::text,n.data) from private.hand_notes n where not exists (select 1 from private.hand_trades t where t.id=n.id and t.login::text is distinct from me)),'{}'),
    'sync', (select value::jsonb from private.config where key='naplo_sync'));
end $$;
