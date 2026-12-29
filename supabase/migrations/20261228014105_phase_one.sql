create table public.gyms(id uuid primary key default gen_random_uuid(), name text not null unique check(length(trim(name)) between 3 and 80));
create unique index gym_name_key on public.gyms(lower(trim(name)));
create table public.profiles(
 id uuid primary key references auth.users on delete cascade, name text not null check(length(trim(name)) between 1 and 40),
 gym uuid not null references public.gyms, bio text not null check(length(bio)<=240),
 goal text not null, level text not null, days int[] not null check(days <@ array[0,1,2,3,4,5,6] and cardinality(days) between 1 and 7),
 start_hour int not null check(start_hour between 0 and 23), today timestamptz, avatar text check(length(avatar)<=120000 and avatar like 'data:image/jpeg;base64,%'));
create table public.blocks(owner uuid default auth.uid() references auth.users on delete cascade, target uuid references auth.users on delete cascade,primary key(owner,target),check(owner<>target));
create table public.reports(id uuid primary key default gen_random_uuid(), owner uuid not null default auth.uid() references auth.users on delete cascade,target uuid not null references auth.users on delete cascade, reason text not null check(length(trim(reason)) between 1 and 500), created timestamptz default now(),check(owner<>target));
create table public.links(id uuid primary key default gen_random_uuid(), sender uuid not null default auth.uid() references public.profiles on delete cascade, recipient uuid not null references public.profiles on delete cascade, accepted boolean not null default false, created timestamptz default now(),check(sender<>recipient));
create unique index one_pair on public.links(least(sender,recipient),greatest(sender,recipient));
create table public.activity(id uuid primary key default gen_random_uuid(),sender uuid not null default auth.uid() references public.profiles on delete cascade,recipient uuid not null references public.profiles on delete cascade, body text not null check(length(trim(body)) between 1 and 1200), scheduled timestamptz, status text not null default 'pending' check(status in ('pending','accepted','declined')), created timestamptz not null default now(), check(sender<>recipient));
create index activity_in on public.activity(recipient,created);
create index activity_out on public.activity(sender,created);
create function public.can_contact(other_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and not exists(select from public.blocks where (owner=auth.uid() and target=other_id) or (target=auth.uid() and owner=other_id))
$$;
revoke all on function public.can_contact(uuid) from public,anon;
grant execute on function public.can_contact(uuid) to authenticated;
alter table public.profiles enable row level security;
alter table public.gyms enable row level security;
alter table public.links enable row level security;
alter table public.activity enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
revoke all on public.profiles,public.gyms,public.links,public.activity,public.blocks,public.reports from public,anon,authenticated;
grant select on public.profiles,public.gyms,public.links,public.activity,public.blocks to authenticated;
grant insert,update on public.profiles to authenticated;
grant insert(name) on public.gyms to authenticated;
grant insert(target),delete on public.blocks to authenticated;
grant insert(target,reason) on public.reports to authenticated;
grant insert(recipient),update(accepted),delete on public.links to authenticated;
grant insert(recipient,body,scheduled),update(status) on public.activity to authenticated;
create policy gym_read on public.gyms for select to authenticated using(true);
create policy gym_add on public.gyms for insert to authenticated with check(auth.uid() is not null);
create policy profile_read on public.profiles for select to authenticated using(public.can_contact(id));
create policy profile_add on public.profiles for insert to authenticated with check(id=auth.uid());
create policy profile_edit on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy own_blocks on public.blocks for all to authenticated using(owner=auth.uid()) with check(owner=auth.uid());
create policy report on public.reports for insert to authenticated with check(owner=auth.uid());
create policy see_link on public.links for select to authenticated using((sender=auth.uid() and public.can_contact(recipient)) or (recipient=auth.uid() and public.can_contact(sender)));
create policy request on public.links for insert to authenticated with check(sender=auth.uid() and not accepted and public.can_contact(recipient));
create policy accept on public.links for update to authenticated using(recipient=auth.uid() and not accepted and public.can_contact(sender)) with check(recipient=auth.uid() and accepted);
create policy remove on public.links for delete to authenticated using(auth.uid() in(sender,recipient));
create policy read_thread on public.activity for select to authenticated using((sender=auth.uid() and public.can_contact(recipient)) or (recipient=auth.uid() and public.can_contact(sender)));
create policy send on public.activity for insert to authenticated with check(sender=auth.uid() and public.can_contact(recipient) and (scheduled is null or scheduled>now()) and exists(select from public.links l where l.accepted and ((l.sender=auth.uid() and l.recipient=activity.recipient) or (l.recipient=auth.uid() and l.sender=activity.recipient))));
create policy respond on public.activity for update to authenticated using(recipient=auth.uid() and scheduled>now() and status='pending' and public.can_contact(sender)) with check(recipient=auth.uid() and status in ('accepted','declined'));
alter publication supabase_realtime add table public.activity, public.links;
