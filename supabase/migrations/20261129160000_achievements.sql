-- Achievements (decision #63): badges counted only from what the server already records, never from the client.
-- They pay nothing, so there is nothing to farm; each is recorded once, with the moment it was earned.
-- Keep in step with src/features/journal/achievements.ts (a unit test checks the copy).

create table public.achievements (
  id text primary key check (id ~ '^[a-z0-9_]{1,32}$'),
  category text not null check (category in ('exploration', 'learning', 'combat', 'collection', 'social', 'events')),
  goal int not null check (goal >= 1),
  sort int not null unique
);

create table public.player_achievements (
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement_id text not null references public.achievements (id),
  earned_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

revoke all on public.achievements, public.player_achievements from anon, authenticated;
grant select on public.achievements, public.player_achievements to authenticated;
alter table public.achievements enable row level security;
alter table public.player_achievements enable row level security;
create policy "game content" on public.achievements for select to authenticated using (true);
create policy "own rows" on public.player_achievements for select to authenticated using (user_id = (select auth.uid()));

insert into public.achievements (id, category, goal, sort) values
  ('first_adventure', 'exploration', 1, 1),
  ('chapter_one', 'exploration', 1, 2),
  ('island_explorer', 'exploration', 5, 3),
  ('forest_guardian', 'exploration', 1, 4),
  ('first_answers', 'learning', 25, 5),
  ('bookworm', 'learning', 20, 6),
  ('code_master', 'learning', 1, 7),
  ('math_genius', 'learning', 10, 8),
  ('perfect_scholar', 'learning', 10, 9),
  ('week_streak', 'learning', 7, 10),
  ('monster_hunter', 'combat', 10, 11),
  ('monster_master', 'combat', 100, 12),
  ('boss_slayer', 'combat', 1, 13),
  ('all_bosses', 'combat', 5, 14),
  ('pet_master', 'collection', 1, 15),
  ('collector', 'collection', 10, 16),
  ('island_builder', 'collection', 10, 17),
  ('team_player', 'social', 5, 18),
  ('festival_friend', 'events', 1, 19);

-- "Mastered", as src/features/learning/mastery.ts: 85% or more, 6 tries or more, remembered for a week.
create or replace function public.achievement_progress(p_user uuid) returns table (id text, progress int)
language sql stable security definer set search_path = '' as $$
  with done as (select quest_id from public.story_progress where user_id = p_user and completed_at is not null),
       wins as (select monster_id from public.encounters where user_id = p_user and status = 'won'),
       mastered as (select subject_id from public.topic_mastery
                    where user_id = p_user and mastery >= 0.85 and attempts >= 6 and strength_days >= 7)
  select 'first_adventure', (select count(*) from done where quest_id = 'gh_arrival')::int
  union all select 'chapter_one', (select count(*) from done where quest_id = 'gh_voyage')::int
  union all select 'island_explorer', (select count(*) from unnest(array['greenhaven', 'science_island', 'mathematics_mountains', 'technology_city', 'language_kingdom']) p
                                       where exists (select 1 from wins w where w.monster_id = any (public.story_monsters(p))))::int
  union all select 'forest_guardian', (select count(*) from done where quest_id = 'sc_rafflesia')::int
  union all select 'first_answers', (select count(*) from public.question_attempts where user_id = p_user and correct)::int
  union all select 'bookworm', (select count(*) from public.lesson_rewards where user_id = p_user)::int
  union all select 'code_master', (select (count(*) > 0 and count(*) = count(r.lesson_id))::int
                                   from public.lessons l left join public.lesson_rewards r on r.lesson_id = l.id and r.user_id = p_user
                                   where l.course_id = 'python-basics' and l.status <> 'rejected')
  union all select 'math_genius', (select count(*) from mastered where subject_id = 'mathematics')::int
  union all select 'perfect_scholar', (select count(*) from mastered)::int
  union all select 'week_streak', coalesce((public.streak_from_days(
              array(select day from public.learning_days where user_id = p_user),
              coalesce((select max(day) from public.learning_days where user_id = p_user), current_date)) ->> 'best')::int, 0)
  union all select 'monster_hunter', (select count(*) from wins)::int
  union all select 'monster_master', (select count(*) from wins)::int
  union all select 'boss_slayer', (select count(*) from public.boss_runs where user_id = p_user and status = 'won')::int
  union all select 'all_bosses', (select count(distinct boss_id) from public.boss_runs where user_id = p_user and status = 'won')::int
  union all select 'pet_master', (select count(*) from public.player_pets where user_id = p_user and stage = 'adult')::int
  union all select 'collector', (select count(*) from public.player_items where user_id = p_user)::int
  union all select 'island_builder', (select count(*) from public.island_items where user_id = p_user)::int
  union all select 'team_player', (select count(distinct (place, project)) from public.camp_contributions where user_id = p_user)::int
  union all select 'festival_friend', (select count(*) from public.player_items i join public.shop_items s on s.id = i.item_id
                                       where i.user_id = p_user and s.festival_kind is not null)::int
$$;

/** Every achievement with the player's progress; records any newly earned one and marks it `new` (once). */
create or replace function public.my_achievements() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_new text[];
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  with earned as (
    insert into public.player_achievements (user_id, achievement_id)
    select v_uid, a.id from public.achievements a join public.achievement_progress(v_uid) p on p.id = a.id
    where p.progress >= a.goal
    on conflict do nothing
    returning achievement_id)
  select coalesce(array_agg(achievement_id), '{}') into v_new from earned;

  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', a.id, 'category', a.category, 'goal', a.goal, 'progress', least(p.progress, a.goal),
      'earned_at', pa.earned_at, 'new', a.id = any (v_new)) order by a.sort), '[]'::jsonb)
    from public.achievements a
    join public.achievement_progress(v_uid) p on p.id = a.id
    left join public.player_achievements pa on pa.user_id = v_uid and pa.achievement_id = a.id);
end $$;

revoke execute on function public.achievement_progress(uuid), public.my_achievements() from public, anon;
revoke execute on function public.achievement_progress(uuid) from authenticated;
grant execute on function public.my_achievements() to authenticated;
