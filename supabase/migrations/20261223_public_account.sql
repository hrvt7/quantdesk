-- The public account shown on /elo: 100 000 € at a fixed opening rate, balance kept by scalp_write like the other accounts.
do $$ declare d text; begin
  select pg_get_functiondef('public.scalp_write(text,jsonb)'::regprocedure) into d;
  if position('''eur500x'',''elo''' in d) = 0 then execute replace(d, 'array[''eur500'',''eur500x'']', 'array[''eur500'',''eur500x'',''elo'']'); end if;
end $$;
insert into public.paper_account (id, start_balance, balance)
select 'elo', round(100000 * 1.0716, 2), round(100000 * 1.0716, 2) where not exists (select 1 from public.paper_account where id = 'elo');
