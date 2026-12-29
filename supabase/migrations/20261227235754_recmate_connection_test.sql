create table public.todos (title text primary key);
alter table public.todos enable row level security;
revoke all on public.todos from public, anon, authenticated;
grant select on public.todos to anon, authenticated;
create policy "Read test row" on public.todos for select to anon, authenticated using (true);
insert into public.todos (title) values ('RecMate connected!');
