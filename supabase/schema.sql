-- SecureAquaTwin dashboard: people, incidents, reports and the event log.
-- Row level security is on everywhere. Readings and reports are visible to signed-in staff only.

create table if not exists public.staff (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '',
  role text not null default 'Viewer' check (role in ('Operator','Analyst','Viewer')),
  created_at timestamptz not null default now()
);

create table if not exists public.incidents (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  kind text not null check (kind in ('practice','file')),
  source_name text not null default '',
  sensor int not null,
  alarm_step int not null,
  value real not null,
  wells_off text[] not null default '{}',
  alarm_limit real not null,
  status text not null check (status in ('new','ack','closed')),
  visits jsonb not null default '{}',
  actions jsonb not null default '[]',
  truth jsonb,
  top jsonb,
  set90 int,
  plots int,
  series jsonb,
  reason text,
  note text,
  closed_step int,
  opened_by uuid references public.staff(id),
  closed_by uuid references public.staff(id),
  closed_by_name text,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index if not exists incidents_created_idx on public.incidents (created_at desc);

create table if not exists public.events (
  n bigint generated always as identity primary key,
  who text not null,
  who_id uuid references public.staff(id),
  text text not null,
  prev text not null unique,                 -- one entry can follow another only once, so two people writing together cannot split the chain
  hash text not null,
  at timestamptz not null default now()
);

alter table public.staff enable row level security;
alter table public.incidents enable row level security;
alter table public.events enable row level security;

-- who am I, without reading the table inside its own policy
create or replace function public.my_role() returns text language sql stable security definer set search_path = public as
$$ select coalesce((select role from public.staff where id = auth.uid()), 'none') $$;

drop policy if exists staff_read on public.staff;
drop policy if exists staff_self on public.staff;
drop policy if exists incidents_read on public.incidents;
drop policy if exists incidents_write on public.incidents;
drop policy if exists incidents_update on public.incidents;
drop policy if exists events_read on public.events;
drop policy if exists events_write on public.events;

create policy staff_read on public.staff for select to authenticated using (true);
create policy staff_self on public.staff for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and role = public.my_role());  -- nobody promotes themselves

create policy incidents_read on public.incidents for select to authenticated using (true);
create policy incidents_write on public.incidents for insert to authenticated with check (public.my_role() in ('Operator','Analyst'));
create policy incidents_update on public.incidents for update to authenticated using (public.my_role() = 'Operator') with check (public.my_role() = 'Operator');

create policy events_read on public.events for select to authenticated using (true);
create policy events_write on public.events for insert to authenticated with check (who_id = auth.uid());  -- only under your own account
-- the log is append only: no update or delete policy exists, so no dashboard user can change or remove an entry (the project owner can, in Supabase itself; Check the log then shows it)

-- a new sign-up becomes a Viewer until an owner changes the role in the table editor
create or replace function public.on_new_user() returns trigger language plpgsql security definer set search_path = public as
$$ begin insert into public.staff (id, name, role) values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)), 'Viewer') on conflict (id) do nothing; return new; end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.on_new_user();

-- the row level security policies decide WHICH rows; these grants decide whether the Data API role may touch the table at all
grant usage on schema public to authenticated;
grant select, insert, update on public.incidents to authenticated;
grant select, insert on public.events to authenticated;
grant usage, select on sequence public.events_n_seq to authenticated;
grant select, update on public.staff to authenticated;
revoke execute on function public.my_role(), public.on_new_user() from public, anon, authenticated;
grant execute on function public.my_role() to authenticated;
revoke all on public.incidents, public.events, public.staff from anon;   -- signed-out visitors get nothing

-- the dashboard subscribes to new incidents and events
alter publication supabase_realtime add table public.incidents;
alter publication supabase_realtime add table public.events;
