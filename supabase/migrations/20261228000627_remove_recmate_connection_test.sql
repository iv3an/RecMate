do $$
begin
  lock table public.todos in access exclusive mode;
  if (select count(*) from public.todos) <> 1 or not exists (select from public.todos where title = 'RecMate connected!') then
    raise exception 'Unexpected test data';
  end if;
  drop table public.todos restrict;
end $$;
