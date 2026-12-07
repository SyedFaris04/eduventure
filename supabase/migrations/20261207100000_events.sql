-- The event system (decision #93): one events table for festivals and admin-made challenges, their goals, what each
-- player contributed (once per source) and the rewards paid. The six festivals move in as festival rows; the old
-- festivals table becomes a read-only view of them, so every festival function keeps working unchanged.
-- Spec: docs/superpowers/specs/2026-12-07-event-system-design.md

create table public.events (
  id text primary key check (id ~ '^[a-z0-9_]{1,40}$'),
  kind text not null check (kind in ('festival', 'challenge')),
  festival_kind text check (festival_kind in ('school_holiday', 'cny', 'raya', 'merdeka', 'deepavali')),
  name_en text check (char_length(name_en) between 1 and 80),
  name_ms text check (char_length(name_ms) between 1 and 80),
  description_en text check (char_length(description_en) between 1 and 240),
  description_ms text check (char_length(description_ms) between 1 and 240),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  published_at timestamptz,
  ended_early_at timestamptz,
  min_level int not null default 1 check (min_level >= 1),
  max_level int,
  age_bands text[] not null default '{under13,teen,adult}'
    check (cardinality(age_bands) > 0 and age_bands <@ array['under13', 'teen', 'adult']),
  reward_xp int not null default 0 check (reward_xp between 0 and 300),
  reward_gold int not null default 0 check (reward_gold between 0 and 150),
  reward_item text references public.shop_items (id),
  test_only boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (max_level is null or max_level >= min_level),
  check ((kind = 'festival') = (festival_kind is not null)),
  check (kind = 'festival' or (name_en is not null and name_ms is not null and description_en is not null and description_ms is not null))
);

create table public.event_objectives (
  event_id text not null references public.events (id) on delete cascade,
  idx int not null check (idx between 1 and 3),
  kind text not null check (kind in ('answer_correct', 'answer_subject', 'answer_topic', 'defeat_monsters', 'defeat_island',
                                     'harvest', 'lesson', 'story_quest')),
  subject_id text references public.subjects (id),
  topic text check (char_length(topic) between 1 and 120),
  island_id text references public.islands (id),
  target int not null check (target between 1 and 200),
  primary key (event_id, idx),
  check ((kind in ('answer_subject', 'answer_topic')) = (subject_id is not null)),
  check ((kind = 'answer_topic') = (topic is not null)),
  check ((kind = 'defeat_island') = (island_id is not null))
);

-- What counted, once per source (a question, a battle, a harvest, a lesson, a quest). Progress is the row count.
create table public.event_contributions (
  event_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  idx int not null,
  source text not null,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id, idx, source),
  foreign key (event_id, idx) references public.event_objectives (event_id, idx) on delete cascade
);

create table public.event_rewards (
  event_id text not null references public.events (id),
  user_id uuid not null references auth.users (id) on delete cascade,
  claimed_at timestamptz not null default now(),
  xp int not null,
  gold int not null,
  item text,
  primary key (event_id, user_id)
);

alter table public.events enable row level security;
alter table public.event_objectives enable row level security;
alter table public.event_contributions enable row level security;
alter table public.event_rewards enable row level security;
revoke all on public.events, public.event_objectives, public.event_contributions, public.event_rewards from public, anon, authenticated;

-- Festivals move in: from 00:00 Malaysia time on the first day to 00:00 on the day after the last.
insert into public.events (id, kind, festival_kind, starts_at, ends_at, published_at)
select id, 'festival', kind, starts_on::timestamp at time zone 'Asia/Kuala_Lumpur',
       (ends_on + 1)::timestamp at time zone 'Asia/Kuala_Lumpur', now()
from public.festivals;

alter table public.festival_previews drop constraint festival_previews_festival_id_fkey;
alter table public.festival_previews add constraint festival_previews_festival_id_fkey
  foreign key (festival_id) references public.events (id) on delete cascade;

-- active_festivals returns the table's row type, so it goes first and comes back on the view.
drop function public.active_festivals(uuid);
drop table public.festivals;

-- The same columns as the old table, in Malaysia days. Players read it; nobody writes it (dates change in /admin).
create view public.festivals as
select e.id, e.festival_kind as kind,
       (e.starts_at at time zone 'Asia/Kuala_Lumpur')::date as starts_on,
       (e.ends_at at time zone 'Asia/Kuala_Lumpur')::date - 1 as ends_on
from public.events e
where e.kind = 'festival';

revoke all on public.festivals from public, anon, authenticated;
grant select on public.festivals to authenticated;

-- As in 20261120100000_festivals.sql, now on the view.
create or replace function public.active_festivals(p_user uuid) returns setof public.festivals
language sql stable security definer set search_path = '' as $$
  select distinct on (f.kind) f.id, f.kind, f.starts_on, f.ends_on
  from (
    select f.*, 0 as rank from public.festival_previews p join public.festivals f on f.id = p.festival_id
    where p.user_id = p_user and exists (select 1 from public.admin_roles r where r.user_id = p_user and r.role = 'admin')
    union all
    select f.*, 1 from public.festivals f
    where (now() at time zone 'Asia/Kuala_Lumpur')::date between f.starts_on and f.ends_on
  ) f
  order by f.kind, f.rank, f.starts_on
$$;
revoke execute on function public.active_festivals(uuid) from public, anon, authenticated;

-- As in 20261120100003_festival_moved.sql, now on events: festival-long missions are keyed on the festival's first
-- Malaysia day, so they move with it.
create or replace function public.festival_moved() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_old date := (old.starts_at at time zone 'Asia/Kuala_Lumpur')::date;
  v_new date := (new.starts_at at time zone 'Asia/Kuala_Lumpur')::date;
begin
  if new.kind = 'festival' and v_new is distinct from v_old then
    update public.player_missions m set period_start = v_new
    from public.mission_templates t
    where t.id = m.template_id and t.festival_kind = old.festival_kind and t.period = 'festival' and m.period_start = v_old;
  end if;
  return new;
end $$;

create trigger festival_moved after update of starts_at on public.events
  for each row execute function public.festival_moved();
revoke execute on function public.festival_moved() from public, anon, authenticated;

-- An event's status, from the server's clock. Never stored.
create or replace function public.event_status(e public.events) returns text
language sql stable set search_path = '' as $$
  select case
    when e.published_at is null then 'draft'
    when e.ended_early_at is not null or now() >= e.ends_at then 'ended'
    when now() < e.starts_at then 'upcoming'
    else 'live'
  end
$$;
revoke execute on function public.event_status(public.events) from public, anon, authenticated;
