-- The public Telegram channel the bot posts the trades of the public account to. Set by the webhook when the owner makes the bot an admin there.
create or replace function public.get_notify_config(token text) returns jsonb language plpgsql security definer set search_path to 'public','private' as $$
declare ok boolean;
begin
  select value = token into ok from private.config where key = 'scan_token';
  if not coalesce(ok,false) then raise exception 'unauthorized'; end if;
  return jsonb_build_object(
    'bot', (select value from private.config where key = 'telegram_bot_token'),
    'chat', (select value from private.config where key = 'telegram_chat_id'),
    'channel', (select value from private.config where key = 'telegram_channel_id'));
end $$;
create or replace function public.set_channel(token text, id text) returns void language plpgsql security definer set search_path to 'public','private' as $$
declare ok boolean;
begin
  select value = token into ok from private.config where key = 'scan_token';
  if not coalesce(ok,false) then raise exception 'unauthorized'; end if;
  if id is null then delete from private.config where key = 'telegram_channel_id'; return; end if;
  if id !~ '^-100[0-9]{5,20}$' then raise exception 'not a channel id'; end if;
  insert into private.config(key, value) values ('telegram_channel_id', id) on conflict (key) do update set value = excluded.value;
end $$;
