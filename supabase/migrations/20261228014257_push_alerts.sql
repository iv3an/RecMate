create extension if not exists pg_net with schema extensions;
create table public.push_devices(owner uuid primary key default auth.uid() references auth.users on delete cascade,token text not null unique check(token ~ '^(Expo|Exponent)PushToken\[[a-zA-Z0-9_-]{10,128}\]$'),last_sent timestamptz);
alter table public.push_devices enable row level security;
revoke all on public.push_devices from public,anon,authenticated;
grant select,insert(owner,token),update(owner,token),delete on public.push_devices to authenticated;
create policy own_device on public.push_devices for all to authenticated using(owner=auth.uid()) with check(owner=auth.uid());
create function public.alert_partner() returns trigger language plpgsql security definer set search_path='' as $$
declare dest uuid; device text; msg text;
begin
 dest:=case when tg_op='INSERT' then new.recipient else new.sender end;
 if exists(select from public.blocks where (owner=new.sender and target=new.recipient) or (owner=new.recipient and target=new.sender)) then return new; end if;
 if tg_table_name='links' then
  msg:=case when tg_op='INSERT' then 'New partner request' else 'Partner request accepted' end;
 else
  msg:=case when tg_op='UPDATE' then 'Workout invitation updated' when new.scheduled is null then 'New message' else 'New workout invitation' end;
 end if;
 update public.push_devices set last_sent=now() where owner=dest and (last_sent is null or last_sent<now()-interval '20 seconds') returning token into device;
 if device is not null then
  perform net.http_post(url:='https://exp.host/--/api/v2/push/send',body:=jsonb_build_object('to',device,'title','RecMate','body',msg,'sound','default'));
 end if;
 return new;
end $$;
revoke all on function public.alert_partner() from public,anon,authenticated;
create trigger notify_link after insert or update on public.links for each row execute function public.alert_partner();
create trigger notify_activity after insert or update on public.activity for each row execute function public.alert_partner();
