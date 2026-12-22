-- applied Dec 22, 2026 as alpaca_exit_real_fill: closed Alpaca paper rows take the broker's real exit price and time
create or replace function public.alpaca_exit(token text, trade_id text, fill numeric, filled_at timestamptz) returns jsonb
language plpgsql security definer set search_path to 'public','private' as $$
declare ok boolean; n int;
begin
  select value = token into ok from private.config where key = 'scan_token';
  if not coalesce(ok,false) then raise exception 'unauthorized'; end if;
  if not (fill > 0) or filled_at is null then raise exception 'bad fill'; end if;
  update public.scalp_trades s set exit = fill, closed_at = filled_at, fee = 0,
    gross = round((case when s.side = 'buy' then 1 else -1 end) * (fill - s.entry) * s.qty, 2),
    pnl = round((case when s.side = 'buy' then 1 else -1 end) * (fill - s.entry) * s.qty, 2),
    r = case when s.r is null then null else round((case when s.side = 'buy' then 1 else -1 end) * (fill - s.entry) / nullif(abs(s.entry - coalesce(s.init_stop, s.stop)), 0), 3) end,
    regime = coalesce(s.regime, '') || ' · valódi zárás ' || fill
  where s.id = trade_id and s.account = 'alpaca' and s.status = 'lezárt' and coalesce(s.regime, '') not like '%valódi zárás%';
  get diagnostics n = row_count;
  return jsonb_build_object('updated', n);
end $$;
