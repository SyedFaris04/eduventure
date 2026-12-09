-- Phase 9 (decision #98): two daily totals for the owner's player numbers, real players only (decisions #84, #85).
-- Level-ups: a trigger on topic_mastery adds 1 when a topic rises to Improving, Confident or Mastered.
-- Frame rates: the world sends a few readings a visit; each adds 1 to its day, platform, device, setting and band.
-- Neither table holds a player id. frame_rate_noted keeps only each player's last reading time, for the 5-minute limit.

create table public.level_ups (
  day date not null,
  level text not null check (level in ('improving', 'confident', 'mastered')),
  n int not null default 0,
  primary key (day, level)
);

create table public.frame_rates (
  day date not null,
  platform text not null check (platform in ('web', 'android')),
  device text not null check (device in ('phone', 'tablet', 'desktop')),
  quality text not null check (quality in ('low', 'normal', 'high')),
  band text not null check (band in ('under_20', '20_29', '30_44', '45_plus')),
  n int not null default 0,
  primary key (day, platform, device, quality, band)
);

create table public.frame_rate_noted (
  user_id uuid primary key references auth.users (id) on delete cascade,
  at timestamptz not null
);

alter table public.level_ups enable row level security;
alter table public.frame_rates enable row level security;
alter table public.frame_rate_noted enable row level security;
revoke all on public.level_ups, public.frame_rates, public.frame_rate_noted from public, anon, authenticated;

-- A real player, as admin_stats counts them: no test mark, account made on or after 5 Dec 2026 (Malaysia time).
create or replace function public.is_real_player(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    where u.id = p_user
      and coalesce(u.raw_user_meta_data ->> 'test', '') <> 'true'
      and u.created_at >= (date '2026-12-05'::timestamp at time zone 'Asia/Kuala_Lumpur'))
$$;

-- The six levels, as masteryLevel in src/features/learning/mastery.ts (decision #61). analytics-ok.sql and
-- masteryCases.test.ts check the same cases against both.
create or replace function public.mastery_level(p_attempts int, p_mastery numeric, p_strength_days numeric) returns text
language sql immutable set search_path = '' as $$
  select case
    when coalesce(p_attempts, 0) = 0 then 'not_started'
    when p_attempts < 3 then 'exploring'
    when p_mastery < 0.6 then 'learning'
    when p_mastery >= 0.85 and p_attempts >= 6 and p_strength_days >= 7 then 'mastered'
    when p_mastery >= 0.75 and p_strength_days >= 3 then 'confident'
    else 'improving'
  end
$$;

-- Runs on every answer: only a rise into a counted level reads anything (is_real_player) or writes.
create or replace function public.count_level_up() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_order constant text[] := array['not_started', 'exploring', 'learning', 'improving', 'confident', 'mastered'];
  v_new text := public.mastery_level(new.attempts, new.mastery, new.strength_days);
  v_old text;
begin
  if v_new not in ('improving', 'confident', 'mastered') then return null; end if;
  v_old := case when tg_op = 'INSERT' then 'not_started' else public.mastery_level(old.attempts, old.mastery, old.strength_days) end;
  if array_position(v_order, v_new) > array_position(v_order, v_old) and public.is_real_player(new.user_id) then
    insert into public.level_ups (day, level, n) values ((now() at time zone 'Asia/Kuala_Lumpur')::date, v_new, 1)
    on conflict (day, level) do update set n = public.level_ups.n + 1;
  end if;
  return null;
end $$;

create trigger topic_mastery_level_up after insert or update on public.topic_mastery
for each row execute function public.count_level_up();

-- One reading from the world (src/world3d/frameRate.ts). Test players' readings, and a second reading within
-- 5 minutes, are dropped quietly: the game sends and forgets.
create or replace function public.note_frame_rate(p_platform text, p_device text, p_quality text, p_fps int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_fps int;
  v_band text;
begin
  if v_uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if p_platform is null or p_platform not in ('web', 'android')
     or p_device is null or p_device not in ('phone', 'tablet', 'desktop')
     or p_quality is null or p_quality not in ('low', 'normal', 'high')
     or p_fps is null then
    raise exception 'Bad reading' using errcode = '22023';
  end if;
  if not public.is_real_player(v_uid) then return; end if;

  insert into public.frame_rate_noted (user_id, at) values (v_uid, now())
  on conflict (user_id) do update set at = now() where public.frame_rate_noted.at <= now() - interval '5 minutes';
  if not found then return; end if;

  v_fps := least(greatest(p_fps, 1), 240);
  v_band := case when v_fps < 20 then 'under_20' when v_fps < 30 then '20_29' when v_fps < 45 then '30_44' else '45_plus' end;
  insert into public.frame_rates (day, platform, device, quality, band, n)
  values ((now() at time zone 'Asia/Kuala_Lumpur')::date, p_platform, p_device, p_quality, v_band, 1)
  on conflict (day, platform, device, quality, band) do update set n = public.frame_rates.n + 1;
end $$;

revoke execute on function public.is_real_player(uuid) from public, anon, authenticated;
revoke execute on function public.mastery_level(int, numeric, numeric) from public, anon, authenticated;
revoke execute on function public.count_level_up() from public, anon, authenticated;
revoke execute on function public.note_frame_rate(text, text, text, int) from public, anon;
grant execute on function public.note_frame_rate(text, text, text, int) to authenticated;
