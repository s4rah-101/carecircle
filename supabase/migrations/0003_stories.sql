-- The memory book: questions asked of the person being cared for, and their
-- answers. CarePulse never reads these, so they are never sent to the AI.
create table public.stories (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.care_circles (id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  question text not null check (length(trim(question)) between 1 and 300),
  answer text not null check (length(trim(answer)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index on public.stories (circle_id, created_at desc);

-- Supabase grants everything on new tables by default. Take it back first.
revoke all on public.stories from anon, authenticated;
grant select, insert (circle_id, question, answer), delete on public.stories to authenticated;

alter table public.stories enable row level security;

create policy "members read stories" on public.stories
  for select to authenticated using (private.is_member(circle_id));
create policy "members add stories" on public.stories
  for insert to authenticated with check (private.is_member(circle_id));
create policy "authors delete the stories they saved" on public.stories
  for delete to authenticated
  using (private.is_member(circle_id) and author_id = auth.uid());
