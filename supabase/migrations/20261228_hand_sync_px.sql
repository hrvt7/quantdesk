-- applied as hand_sync_px: public.hand_sync keeps 'px' (symbol -> middle price of the broker, at most 12, checked by private.px_ok) in private.config 'naplo_sync'
create or replace function private.px_ok(x jsonb) returns jsonb language sql immutable as $$
  select case when jsonb_typeof(x)='object' then (select jsonb_object_agg(k,v) from (select k,v from jsonb_each(x) t(k,v) where k ~ '^[A-Za-z0-9._#-]{1,24}$' and jsonb_typeof(v)='number' limit 12) q) end $$;
revoke all on function private.px_ok(jsonb) from public;
