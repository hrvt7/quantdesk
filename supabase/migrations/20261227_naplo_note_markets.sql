-- The followed markets (id 16) and drawings of any chosen market (ids 17-99) may be long too (applied Dec 27, 2026)
create or replace function public.naplo_note(token text, tid text, note jsonb) returns text language plpgsql security definer set search_path to 'private' as $$
begin
  if not private.naplo_ok(token) then return 'login'; end if;
  if tid !~ '^[0-9]{1,18}$' or note is null or jsonb_typeof(note) <> 'object' or length(note::text) > (case when tid::bigint between 10 and 99 then 20000 else 4000 end) then return 'bad'; end if;
  insert into private.hand_notes(id,data) values(tid::bigint,note) on conflict(id) do update set data=excluded.data, updated=now();
  return 'ok';
end $$;
