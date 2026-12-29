-- Live readings of the markets (lib/elemzes.ts): the latest one per market, and a record of when each signal started, settled an hour later.
create table if not exists public.elemzes_now (k text primary key, at timestamptz not null default now(), px numeric not null, note jsonb not null, ev text[] not null default '{}');
create table if not exists public.elemzes_jel (id bigint generated always as identity primary key, at timestamptz not null default now(), k text not null, key text not null, side smallint not null, px numeric not null, px60 numeric, at60 timestamptz);
create index if not exists elemzes_jel_k on public.elemzes_jel(k, key, side, at desc);
create index if not exists elemzes_jel_open on public.elemzes_jel(at) where px60 is null;
alter table public.elemzes_now enable row level security;
alter table public.elemzes_jel enable row level security;

-- rows: [{k, px, note, ev: [{key, side}]}]. A signal counts once when it appears (not again within the hour), and is settled with the price 60 to 66 minutes later; a missed settlement stays empty and is not counted.
create or replace function public.elemzes_write(token text, rows jsonb) returns int
language plpgsql security definer set search_path to 'public','private' as $$
declare ok boolean; r jsonb; cur text[]; old text[]; n int := 0;
begin
  select value = token into ok from private.config where key = 'scan_token';
  if not coalesce(ok,false) then raise exception 'unauthorized'; end if;
  for r in select * from jsonb_array_elements(rows) loop
    select coalesce(array_agg((e->>'key') || '|' || (e->>'side')), '{}') into cur from jsonb_array_elements(coalesce(r->'ev','[]'::jsonb)) e;
    select ev into old from public.elemzes_now where k = r->>'k' and at > now() - interval '10 minutes';
    if old is not null then
      insert into public.elemzes_jel(k, key, side, px)
      select r->>'k', split_part(x,'|',1), split_part(x,'|',2)::smallint, (r->>'px')::numeric from unnest(cur) x
      where not x = any(old) and not exists (select 1 from public.elemzes_jel j where j.k = r->>'k' and j.key = split_part(x,'|',1) and j.side = split_part(x,'|',2)::smallint and j.at > now() - interval '60 minutes');
    end if;
    update public.elemzes_jel j set px60 = (r->>'px')::numeric, at60 = now() where j.k = r->>'k' and j.px60 is null and j.at <= now() - interval '60 minutes' and j.at > now() - interval '66 minutes' and not coalesce((r->'note'->>'shut')::boolean, false);
    insert into public.elemzes_now(k, at, px, note, ev) values (r->>'k', now(), (r->>'px')::numeric, r->'note', cur)
    on conflict (k) do update set at = excluded.at, px = excluded.px, note = excluded.note, ev = excluded.ev;
    n := n + 1;
  end loop;
  delete from public.elemzes_jel where px60 is null and at < now() - interval '2 hours';
  return n;
end $$;

-- What the journal reads: the notes, what started in the last 45 minutes, and how often each signal was followed by a move its way.
create or replace function public.elemzes_read() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object(
    'now', (extract(epoch from now()) * 1000)::bigint,
    'notes', coalesce((select jsonb_agg(note || jsonb_build_object('at', (extract(epoch from at) * 1000)::bigint)) from public.elemzes_now), '[]'::jsonb),
    'fresh', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'key', key, 'side', side, 'at', (extract(epoch from at) * 1000)::bigint) order by at desc) from public.elemzes_jel where at > now() - interval '45 minutes'), '[]'::jsonb),
    'stats', coalesce((select jsonb_agg(to_jsonb(s)) from (select k, key, side, count(*)::int n, (count(*) filter (where sign(px60 - px) = side))::int ok from public.elemzes_jel where px60 is not null group by 1, 2, 3) s), '[]'::jsonb))
$$;
revoke all on function public.elemzes_write(text, jsonb) from public;
grant execute on function public.elemzes_write(text, jsonb) to anon, authenticated, service_role;
grant execute on function public.elemzes_read() to anon, authenticated, service_role;
