create table if not exists public.watch_log (id bigint generated always as identity primary key, ts timestamptz not null default now(), key text not null, symbol text not null, text text not null);
create index if not exists watch_log_key_ts on public.watch_log(key, ts desc);
alter table public.watch_log enable row level security;

create or replace function public.watch_claim(token text, rows jsonb) returns text[]
language plpgsql security definer set search_path to 'public','private' as $$
declare ok boolean; r jsonb; res text[] := '{}';
begin
  select value = token into ok from private.config where key = 'scan_token';
  if not coalesce(ok,false) then raise exception 'unauthorized'; end if;
  for r in select * from jsonb_array_elements(rows) loop
    if not exists (select 1 from public.watch_log w where w.key = r->>'key' and w.ts > now() - make_interval(hours => (r->>'cool')::int)) then
      insert into public.watch_log(key, symbol, text) values (r->>'key', r->>'symbol', r->>'text');
      res := res || (r->>'key');
    end if;
  end loop;
  return res;
end $$;

create or replace function public.watch_release(token text, keys text[]) returns void
language plpgsql security definer set search_path to 'public','private' as $$
declare ok boolean;
begin
  select value = token into ok from private.config where key = 'scan_token';
  if not coalesce(ok,false) then raise exception 'unauthorized'; end if;
  delete from public.watch_log w where w.key = any(keys) and w.ts > now() - interval '10 minutes';
end $$;

create or replace function public.liq_hourly(days int) returns table(symbol text, h bigint, usd numeric, longs numeric)
language sql stable security invoker set search_path to 'public' as $$
  select l.symbol, extract(epoch from date_trunc('hour', l.ts))::bigint, sum(l.usd), coalesce(sum(l.usd) filter (where l.pos_side = 'long'), 0)
  from public.liquidations l where l.ts > now() - make_interval(days => least(days, 30)) group by 1, 2
$$;
