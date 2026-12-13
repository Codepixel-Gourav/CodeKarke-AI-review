create table public.learning_progress (
  learner uuid not null references auth.users(id) on delete cascade,
  slot text not null check (length(slot) <= 100 and slot ~ '^codekarke\.[a-z0-9-]+\.(progress|project)\.v1$'),
  payload text not null check (octet_length(payload) <= 32768),
  revision uuid not null default gen_random_uuid(),
  primary key (learner, slot)
);
alter table public.learning_progress enable row level security;
revoke all on public.learning_progress from public, anon, authenticated;
grant select, insert, update on public.learning_progress to authenticated;
create policy own_progress on public.learning_progress for all to authenticated
  using (learner = (select auth.uid())) with check (learner = (select auth.uid()));
