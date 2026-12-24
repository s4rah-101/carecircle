-- CareCircle foundation: tables, access rules, create/join functions.
-- Every shared record carries a circle_id; membership of that circle is the
-- single thing that grants access to it.

create schema if not exists private;

-- ---------------------------------------------------------------- tables

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (length(trim(full_name)) between 1 and 80),
  created_at timestamptz not null default now()
);

create table public.care_circles (
  id uuid primary key default gen_random_uuid(),
  elder_name text not null check (length(trim(elder_name)) between 1 and 80),
  birth_year int check (birth_year between 1900 and 2100),
  city text check (length(city) <= 80),
  notes text check (length(notes) <= 2000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.circle_members (
  circle_id uuid not null references public.care_circles (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('coordinator', 'family', 'caregiver')),
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);
create index on public.circle_members (user_id);

-- Kept apart from care_circles so only the coordinator can read the code.
create table public.circle_invites (
  circle_id uuid primary key references public.care_circles (id) on delete cascade,
  code text not null unique
);

-- The composite foreign keys below mean work can only be given to someone who
-- is in the same circle. If they leave, the item becomes unassigned.
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.care_circles (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  doctor text check (length(doctor) <= 120),
  location text check (length(location) <= 200),
  notes text check (length(notes) <= 2000),
  starts_at timestamptz not null,
  companion_id uuid,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (circle_id, companion_id)
    references public.circle_members (circle_id, user_id)
    on delete set null (companion_id)
);
create index on public.appointments (circle_id, starts_at);

create table public.care_tasks (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.care_circles (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  notes text check (length(notes) <= 2000),
  assignee_id uuid,
  due_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'done')),
  completed_at timestamptz,
  completed_by uuid references public.profiles (id) on delete set null,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (circle_id, assignee_id)
    references public.circle_members (circle_id, user_id)
    on delete set null (assignee_id)
);
create index on public.care_tasks (circle_id, status, due_at);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.care_circles (id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  category text not null default 'general'
    check (category in ('general', 'meals', 'mood', 'activity', 'observation')),
  body text not null check (length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index on public.journal_entries (circle_id, created_at desc);

create table public.carepulse_summaries (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.care_circles (id) on delete cascade,
  period text not null check (period in ('daily', 'weekly')),
  period_start date not null,
  content jsonb not null,
  generated_at timestamptz not null default now(),
  unique (circle_id, period, period_start)
);

-- ------------------------------------------------------ access helpers
-- security definer lets these read circle_members without re-triggering its
-- own policy, which would otherwise recurse forever.

create function private.is_member(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.circle_members m
    where m.circle_id = cid and m.user_id = auth.uid()
  );
$$;

create function private.is_coordinator(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.circle_members m
    where m.circle_id = cid and m.user_id = auth.uid() and m.role = 'coordinator'
  );
$$;

create function private.shares_circle_with(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.circle_members mine
    join public.circle_members theirs on theirs.circle_id = mine.circle_id
    where mine.user_id = auth.uid() and theirs.user_id = uid
  );
$$;

-- ------------------------------------------------------------ triggers

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'New member'), 80)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

-- Who completed a task, and when, is recorded here so it cannot be faked.
create function private.stamp_task_completion() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'done' and old.status <> 'done' then
    new.completed_at := now();
    new.completed_by := auth.uid();
  elsif new.status = 'pending' then
    new.completed_at := null;
    new.completed_by := null;
  end if;
  return new;
end;
$$;

create trigger stamp_task_completion
before update on public.care_tasks
for each row execute function private.stamp_task_completion();

-- ------------------------------------------------- create and join

-- 8 characters from a 32-letter alphabet without the look-alikes I, O, 0, 1.
create function private.new_join_code() returns text
language sql volatile set search_path = '' as $$
  with r as materialized (select uuid_send(gen_random_uuid()) as b)
  select string_agg(
    substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(r.b, i) % 32 + 1, 1), ''
  )
  from r, unnest(array[0, 1, 2, 3, 4, 5, 10, 11]) as i;
$$;

-- When the coordinator removes someone, the code they know stops working.
create function private.renew_join_code() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is distinct from old.user_id then
    update public.circle_invites
    set code = private.new_join_code()
    where circle_id = old.circle_id;
  end if;
  return null;
end;
$$;

create trigger renew_join_code
after delete on public.circle_members
for each row execute function private.renew_join_code();

create function public.create_circle(
  elder_name text,
  birth_year int default null,
  city text default null,
  notes text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Please log in first.';
  end if;

  insert into public.care_circles (elder_name, birth_year, city, notes, created_by)
  values (trim(create_circle.elder_name), create_circle.birth_year,
          create_circle.city, create_circle.notes, auth.uid())
  returning id into new_id;

  insert into public.circle_members (circle_id, user_id, role)
  values (new_id, auth.uid(), 'coordinator');

  insert into public.circle_invites (circle_id, code)
  values (new_id, private.new_join_code());

  return new_id;
end;
$$;

create function public.join_circle(join_code text, member_role text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  target uuid;
begin
  if auth.uid() is null then
    raise exception 'Please log in first.';
  end if;
  if member_role is null or member_role not in ('family', 'caregiver') then
    raise exception 'Choose family or caregiver.';
  end if;

  select i.circle_id into target
  from public.circle_invites i
  where i.code = upper(regexp_replace(join_code, '[^a-zA-Z0-9]', '', 'g'));

  if target is null then
    raise exception 'That code does not match a care circle.';
  end if;

  -- Joining twice keeps the existing role.
  insert into public.circle_members (circle_id, user_id, role)
  values (target, auth.uid(), member_role)
  on conflict do nothing;

  return target;
end;
$$;

-- -------------------------------------------------------- privileges
-- Supabase grants everything to API roles by default. Start from nothing and
-- allow only what the app uses; the policies below then narrow it by row.

revoke all on
  public.profiles, public.care_circles, public.circle_members,
  public.circle_invites, public.appointments, public.care_tasks,
  public.journal_entries, public.carepulse_summaries
from anon, authenticated;

grant select on
  public.profiles, public.care_circles, public.circle_members,
  public.circle_invites, public.appointments, public.care_tasks,
  public.journal_entries, public.carepulse_summaries
to authenticated;

grant update (full_name) on public.profiles to authenticated;
grant update (elder_name, birth_year, city, notes) on public.care_circles to authenticated;
grant delete on public.circle_members to authenticated;

grant insert (circle_id, title, doctor, location, notes, starts_at, companion_id),
      update (title, doctor, location, notes, starts_at, companion_id),
      delete on public.appointments to authenticated;

grant insert (circle_id, title, notes, assignee_id, due_at),
      update (title, notes, assignee_id, due_at, status),
      delete on public.care_tasks to authenticated;

grant insert (circle_id, category, body), delete on public.journal_entries to authenticated;

revoke all on function public.create_circle(text, int, text, text) from public, anon;
revoke all on function public.join_circle(text, text) from public, anon;
grant execute on function public.create_circle(text, int, text, text) to authenticated;
grant execute on function public.join_circle(text, text) to authenticated;

revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function
  private.is_member(uuid), private.is_coordinator(uuid), private.shares_circle_with(uuid)
to authenticated;

-- ---------------------------------------------------- row level security

alter table public.profiles enable row level security;
alter table public.care_circles enable row level security;
alter table public.circle_members enable row level security;
alter table public.circle_invites enable row level security;
alter table public.appointments enable row level security;
alter table public.care_tasks enable row level security;
alter table public.journal_entries enable row level security;
alter table public.carepulse_summaries enable row level security;

create policy "see yourself and your circles' members" on public.profiles
  for select to authenticated
  using (id = auth.uid() or private.shares_circle_with(id));
create policy "rename yourself" on public.profiles
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "members read circle" on public.care_circles
  for select to authenticated using (private.is_member(id));
create policy "coordinator edits circle" on public.care_circles
  for update to authenticated
  using (private.is_coordinator(id)) with check (private.is_coordinator(id));

create policy "members read members" on public.circle_members
  for select to authenticated using (private.is_member(circle_id));
-- The coordinator row itself can't be removed, so a circle always has one.
create policy "leave, or be removed by coordinator" on public.circle_members
  for delete to authenticated
  using (role <> 'coordinator'
         and (user_id = auth.uid() or private.is_coordinator(circle_id)));

create policy "coordinator reads join code" on public.circle_invites
  for select to authenticated using (private.is_coordinator(circle_id));

create policy "members read appointments" on public.appointments
  for select to authenticated using (private.is_member(circle_id));
create policy "members add appointments" on public.appointments
  for insert to authenticated with check (private.is_member(circle_id));
create policy "members edit appointments" on public.appointments
  for update to authenticated
  using (private.is_member(circle_id)) with check (private.is_member(circle_id));
create policy "creator or coordinator deletes appointments" on public.appointments
  for delete to authenticated
  using (private.is_member(circle_id)
         and (created_by = auth.uid() or private.is_coordinator(circle_id)));

create policy "members read tasks" on public.care_tasks
  for select to authenticated using (private.is_member(circle_id));
create policy "members add tasks" on public.care_tasks
  for insert to authenticated with check (private.is_member(circle_id));
create policy "members edit tasks" on public.care_tasks
  for update to authenticated
  using (private.is_member(circle_id)) with check (private.is_member(circle_id));
create policy "creator or coordinator deletes tasks" on public.care_tasks
  for delete to authenticated
  using (private.is_member(circle_id)
         and (created_by = auth.uid() or private.is_coordinator(circle_id)));

create policy "members read journal" on public.journal_entries
  for select to authenticated using (private.is_member(circle_id));
create policy "members add journal entries" on public.journal_entries
  for insert to authenticated with check (private.is_member(circle_id));
create policy "authors delete their entries" on public.journal_entries
  for delete to authenticated
  using (private.is_member(circle_id) and author_id = auth.uid());

-- Read-only for people; the CarePulse function writes these.
create policy "members read summaries" on public.carepulse_summaries
  for select to authenticated using (private.is_member(circle_id));
