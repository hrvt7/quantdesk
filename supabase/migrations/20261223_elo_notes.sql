-- What the AI trader of the public account thinks, decides and learns. Readable by everyone; written only with the scan token.
create table if not exists public.elo_notes (
  id text primary key, ts timestamptz not null default now(), kind text not null check (kind in ('jel','gondolat','döntés','tanulság')),
  symbol text, side text, title text not null default '', body text not null default '', done boolean not null default true, data jsonb not null default '{}');
create index if not exists elo_notes_ts on public.elo_notes (ts desc);
create index if not exists elo_notes_wait on public.elo_notes (ts) where not done;
alter table public.elo_notes enable row level security;
drop policy if exists "elo_notes readable" on public.elo_notes;
create policy "elo_notes readable" on public.elo_notes for select to anon, authenticated using (true);
revoke insert, update, delete on public.elo_notes from anon, authenticated;
create or replace function public.elo_write(token text, payload jsonb) returns int language plpgsql security definer set search_path to 'public','private' as $$
declare ok boolean; t jsonb; n int := 0; begin
  select value = token into ok from private.config where key = 'scan_token';
  if not coalesce(ok,false) then raise exception 'unauthorized'; end if;
  for t in select * from jsonb_array_elements(coalesce(payload->'notes','[]'::jsonb)) loop
    insert into public.elo_notes(id,kind,symbol,side,title,body,done,data) values (t->>'id', t->>'kind', t->>'symbol', t->>'side', coalesce(t->>'title',''), coalesce(t->>'body',''), coalesce((t->>'done')::boolean,true), coalesce(t->'data','{}'::jsonb)) on conflict (id) do nothing;
    n := n + 1;
  end loop;
  -- claiming returns 1 only for the caller that got the row, so two overlapping runs cannot trade the same signal twice
  if payload ? 'claim' then update public.elo_notes set done = true where id = payload->>'claim' and not done; get diagnostics n = row_count; end if;
  return n;
end $$;
revoke all on function public.elo_write(text,jsonb) from public; grant execute on function public.elo_write(text,jsonb) to anon, authenticated;
