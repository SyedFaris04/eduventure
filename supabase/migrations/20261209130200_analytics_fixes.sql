-- Phase 9 review fixes (decision #98).
-- 1. A level-up counts the first time a topic reaches a level. A topic near 60% that falls back to Learning and rises
--    to Improving again isn't a new gain, so topic_mastery keeps the highest level each topic has reached.
-- 2. Frame-rate readings: at most 3 per player per Malaysia day (the most one visit sends), instead of one per
--    5 minutes, which dropped the reading for the level Auto settled on and still let one account send 288 a day.

------------------------------------------------------------------------------------------
-- 1. The highest level reached (0 not started … 5 mastered), filled for existing rows before counting moves to it.
------------------------------------------------------------------------------------------
drop trigger topic_mastery_level_up on public.topic_mastery;

alter table public.topic_mastery add column peak_level smallint not null default 0 check (peak_level between 0 and 5);
update public.topic_mastery
set peak_level = array_position(array['not_started', 'exploring', 'learning', 'improving', 'confident', 'mastered'],
                                public.mastery_level(attempts, mastery, strength_days)) - 1;

-- Runs before every write to a learning row: it keeps the highest level, and only a first rise into a counted level
-- reads anything (is_real_player) or writes a total.
create or replace function public.count_level_up() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_order constant text[] := array['not_started', 'exploring', 'learning', 'improving', 'confident', 'mastered'];
  v_new text := public.mastery_level(new.attempts, new.mastery, new.strength_days);
  v_pos smallint := array_position(v_order, v_new) - 1;
  v_peak smallint;
begin
  v_peak := case when tg_op = 'INSERT' then 0 else old.peak_level end;
  new.peak_level := greatest(v_peak, v_pos);
  if v_pos > v_peak and v_new in ('improving', 'confident', 'mastered') and public.is_real_player(new.user_id) then
    insert into public.level_ups (day, level, n) values ((now() at time zone 'Asia/Kuala_Lumpur')::date, v_new, 1)
    on conflict (day, level) do update set n = public.level_ups.n + 1;
  end if;
  return new;
end $$;

create trigger topic_mastery_level_up before insert or update on public.topic_mastery
for each row execute function public.count_level_up();

revoke execute on function public.count_level_up() from public, anon, authenticated;

------------------------------------------------------------------------------------------
-- 2. Readings per player per day. The table only ever held rate-limit times, so it is made afresh.
------------------------------------------------------------------------------------------
drop table public.frame_rate_noted;
create table public.frame_rate_noted (
  user_id uuid primary key references auth.users (id) on delete cascade,
  day date not null,
  n int not null check (n between 1 and 3)
);
alter table public.frame_rate_noted enable row level security;
revoke all on public.frame_rate_noted from public, anon, authenticated;

create or replace function public.note_frame_rate(p_platform text, p_device text, p_quality text, p_fps int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Kuala_Lumpur')::date;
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

  -- The 4th reading of a day, and any after it, is dropped.
  insert into public.frame_rate_noted (user_id, day, n) values (v_uid, v_today, 1)
  on conflict (user_id) do update
    set day = excluded.day,
        n = case when public.frame_rate_noted.day = excluded.day then public.frame_rate_noted.n + 1 else 1 end
    where public.frame_rate_noted.day <> excluded.day or public.frame_rate_noted.n < 3;
  if not found then return; end if;

  v_fps := least(greatest(p_fps, 1), 240);
  v_band := case when v_fps < 20 then 'under_20' when v_fps < 30 then '20_29' when v_fps < 45 then '30_44' else '45_plus' end;
  insert into public.frame_rates (day, platform, device, quality, band, n)
  values (v_today, p_platform, p_device, p_quality, v_band, 1)
  on conflict (day, platform, device, quality, band) do update set n = public.frame_rates.n + 1;
end $$;
