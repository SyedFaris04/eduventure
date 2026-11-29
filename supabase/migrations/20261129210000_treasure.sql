-- Hidden treasure chests (decision #71): three per island, tucked into quiet corners (src/game/maps/*, '!').
-- Each pays a small discovery reward once per player, recorded here; an opened chest stays open. The server can't
-- see where the player stands, so a script could open them all from anywhere, but it gains 15 small rewards once.
-- Also the "Treasure Hunter" achievement: 5 chests found.

create table public.treasure_chests (
  place text not null,
  x int not null,
  y int not null,
  primary key (place, x, y)
);
create table public.player_chests (
  user_id uuid not null references auth.users (id) on delete cascade,
  place text not null,
  x int not null,
  y int not null,
  opened_at timestamptz not null default now(),
  primary key (user_id, place, x, y),
  foreign key (place, x, y) references public.treasure_chests (place, x, y)
);
revoke all on public.treasure_chests, public.player_chests from anon, authenticated;
grant select on public.player_chests to authenticated;
alter table public.treasure_chests enable row level security;
alter table public.player_chests enable row level security;
create policy "own rows" on public.player_chests for select to authenticated using (user_id = (select auth.uid()));

-- Keep in step with the '!' tiles in src/game/maps (a unit test checks).
insert into public.treasure_chests (place, x, y) values
  ('greenhaven', 1, 1), ('greenhaven', 50, 45), ('greenhaven', 1, 49),
  ('science_island', 8, 4), ('science_island', 58, 53), ('science_island', 1, 55),
  ('mathematics_mountains', 29, 42), ('mathematics_mountains', 58, 1), ('mathematics_mountains', 1, 1),
  ('technology_city', 7, 5), ('technology_city', 58, 53), ('technology_city', 1, 58),
  ('language_kingdom', 4, 1), ('language_kingdom', 58, 53), ('language_kingdom', 1, 58);

/** Opens a chest the first time: 20 gold and 10 XP. A second try, or a chest that doesn't exist, pays nothing. */
create or replace function public.open_chest(p_place text, p_x int, p_y int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_old int;
  v_xp bigint;
  v_level int;
  v_gold bigint;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if not exists (select 1 from public.treasure_chests where place = p_place and x = p_x and y = p_y) then
    raise exception 'No treasure here' using errcode = 'P0002';
  end if;
  insert into public.player_chests (user_id, place, x, y) values (v_uid, p_place, p_x, p_y) on conflict do nothing;
  if not found then raise exception 'Already opened' using errcode = 'P0001'; end if;
  select level into v_old from public.player_xp where user_id = v_uid;
  update public.player_xp set xp = xp + 10, level = public.level_for_xp(xp + 10) where user_id = v_uid returning xp, level into v_xp, v_level;
  update public.player_wallets set gold = gold + 20 where user_id = v_uid returning gold into v_gold;
  return jsonb_build_object('gold', 20, 'xp', 10, 'leveled_up', coalesce(v_level > v_old, false),
    'totals', jsonb_build_object('xp', v_xp, 'level', v_level, 'gold', v_gold));
end $$;

revoke execute on function public.open_chest(text, int, int) from public, anon;
grant execute on function public.open_chest(text, int, int) to authenticated;

insert into public.achievements (id, category, goal, sort) values ('treasure_hunter', 'exploration', 5, 24);

-- The achievement counts now include chests found.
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
  union all select 'maths_explorer', public.field_topics_improving(p_user, 'mathematics_mountains')
  union all select 'science_explorer', public.field_topics_improving(p_user, 'science_island')
  union all select 'tech_explorer', public.field_topics_improving(p_user, 'technology_city')
  union all select 'language_explorer', public.field_topics_improving(p_user, 'language_kingdom')
  union all select 'treasure_hunter', (select count(*) from public.player_chests where user_id = p_user)::int
$$;
