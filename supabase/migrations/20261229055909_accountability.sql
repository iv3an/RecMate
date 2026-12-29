alter table public.profiles add column discoverable boolean not null default true,
 add column split text not null default 'Flexible' check(length(split)<=32),
 add column pace text not null default 'Flexible' check(length(pace)<=32),
 add column style text not null default 'Flexible' check(length(style)<=32);
alter policy profile_read on public.profiles using(public.can_contact(id) and
 (discoverable or id=auth.uid() or exists(select from public.links l where l.accepted and
 ((l.sender=auth.uid() and l.recipient=profiles.id) or (l.recipient=auth.uid() and l.sender=profiles.id)))));
alter policy request on public.links with check(sender=auth.uid() and not accepted and public.can_contact(recipient)
 and exists(select from public.profiles p where p.id=links.recipient and p.discoverable)
 and exists(select from public.profiles p where p.id=auth.uid() and p.discoverable));
create index profile_gym on public.profiles(gym);
create index link_sender on public.links(sender);
create index link_recipient on public.links(recipient);
create index block_target on public.blocks(target);
create index activity_pair on public.activity(least(sender,recipient),greatest(sender,recipient),created desc);

create table public.week_targets(owner uuid default auth.uid() references public.profiles on delete cascade,
 monday date check(extract(isodow from monday)=1), target smallint not null check(target between 1 and 7), primary key(owner,monday));
create table public.training_log(owner uuid default auth.uid() references public.profiles on delete cascade,
 trained date, primary key(owner,trained));
create table public.open_sessions(id uuid primary key default gen_random_uuid(),host uuid not null default auth.uid() references public.profiles on delete cascade,
 gym uuid not null references public.gyms, title text not null check(length(trim(title)) between 1 and 100), starts timestamptz not null,
 created timestamptz not null default now(),unique(host,starts));
create index session_time on public.open_sessions(gym,starts);
create table public.rsvps(session_id uuid references public.open_sessions on delete cascade,member uuid default auth.uid() references public.profiles on delete cascade,primary key(session_id,member));
create index member_sessions on public.rsvps(member);
create table public.attendance(invite uuid references public.activity on delete cascade,member uuid default auth.uid() references public.profiles on delete cascade,primary key(invite,member));
create index attendance_member on public.attendance(member);
alter table public.week_targets enable row level security;
alter table public.training_log enable row level security;
alter table public.open_sessions enable row level security;
alter table public.rsvps enable row level security;
alter table public.attendance enable row level security;
revoke all on public.week_targets,public.training_log,public.open_sessions,public.rsvps,public.attendance from public,anon,authenticated;
grant select,delete on public.week_targets,public.training_log,public.open_sessions,public.rsvps,public.attendance to authenticated;
grant insert,update on public.week_targets to authenticated;
grant insert(trained) on public.training_log to authenticated;
grant insert(gym,title,starts) on public.open_sessions to authenticated;
grant insert(session_id) on public.rsvps to authenticated;
grant insert(invite) on public.attendance to authenticated;
create policy targets_self on public.week_targets for all to authenticated using(owner=auth.uid()) with check(owner=auth.uid());
create policy logs_self on public.training_log for all to authenticated using(owner=auth.uid()) with check(owner=auth.uid() and trained between current_date-8 and current_date+1);
create policy session_read on public.open_sessions for select to authenticated using(host=auth.uid() or
 (public.can_contact(host) and exists(select from public.profiles p where p.id=host and p.discoverable and p.gym=open_sessions.gym)));
create policy session_create on public.open_sessions for insert to authenticated with check(host=auth.uid() and starts between now() and now()+interval '35 days'
 and exists(select from public.profiles p where p.id=host and p.discoverable and p.gym=open_sessions.gym));
create policy session_remove on public.open_sessions for delete to authenticated using(host=auth.uid());
create policy rsvp_read on public.rsvps for select to authenticated using(member=auth.uid() or (public.can_contact(member) and exists(select from public.open_sessions s where s.id=session_id and s.host=auth.uid())));
create policy rsvp_add on public.rsvps for insert to authenticated with check(member=auth.uid()
 and exists(select from public.profiles p where p.id=auth.uid() and p.discoverable)
 and exists(select from public.open_sessions s where s.id=session_id and s.starts>now() and s.host<>auth.uid()));
create policy rsvp_leave on public.rsvps for delete to authenticated using(member=auth.uid());
create policy attendance_read on public.attendance for select to authenticated using(exists(select from public.activity a where a.id=invite and a.status='accepted'));
create policy attendance_add on public.attendance for insert to authenticated with check(member=auth.uid() and exists(select from public.activity a where a.id=invite and a.status='accepted' and a.scheduled between now()-interval '48 hours' and now()));
create policy attendance_undo on public.attendance for delete to authenticated using(member=auth.uid());

create function public.guard_volume() returns trigger language plpgsql security definer set search_path='' as $$
declare n integer; uid uuid:=auth.uid();
begin
 perform pg_advisory_xact_lock(hashtext(uid::text));
 if tg_table_name='links' then select count(*) into n from public.links where sender=uid and created>now()-interval '1 hour';
 elsif tg_table_name='open_sessions' then select count(*)*4 into n from public.open_sessions where host=uid and created>now()-interval '1 hour';
 else select count(*) into n from public.activity where sender=uid and created>now()-interval '1 minute'; end if;
 if n>=32 then raise exception 'Too many requests. Try again later.'; end if;
 return new;
end $$;
revoke all on function public.guard_volume() from public,anon,authenticated;
create trigger limit_requests before insert on public.links for each row execute function public.guard_volume();
create trigger limit_messages before insert on public.activity for each row execute function public.guard_volume();
create trigger limit_sessions before insert on public.open_sessions for each row execute function public.guard_volume();

create function public.remove_my_account(confirmation text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or confirmation is distinct from 'DELETE' or
 not exists(select from auth.sessions s where s.user_id=auth.uid() and s.id=(auth.jwt()->>'session_id')::uuid and s.created_at>now()-interval '10 minutes')
 then raise exception 'Sign out and sign in again before deleting your account.'; end if;
 delete from auth.users where id=auth.uid();
end $$;
revoke all on function public.remove_my_account(text) from public,anon;
grant execute on function public.remove_my_account(text) to authenticated;
