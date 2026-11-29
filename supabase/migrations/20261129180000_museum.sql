-- The Knowledge Museum on My island (decision #66): an exhibit for each field, earned by a learning milestone.
-- 1. Four achievements: five topics of a field at "Improving" or better (as src/features/learning/mastery.ts:
--    3 tries or more and the estimate at 60% or more). Fields are the islands' subjects (public.islands).
-- 2. Museum items: free, but place_island_item refuses one until its achievement is earned, and each stands once.

insert into public.achievements (id, category, goal, sort) values
  ('maths_explorer', 'learning', 5, 20),
  ('science_explorer', 'learning', 5, 21),
  ('tech_explorer', 'learning', 5, 22),
  ('language_explorer', 'learning', 5, 23);

create or replace function public.field_topics_improving(p_user uuid, p_island text) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.topic_mastery m
  where m.user_id = p_user and m.attempts >= 3 and m.mastery >= 0.6
    and m.subject_id = any (coalesce((select subject_ids from public.islands where id = p_island), '{}'))
$$;
revoke execute on function public.field_topics_improving(uuid, text) from public, anon, authenticated;

-- The achievement counts now include the four field milestones.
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
$$;

alter table public.island_catalog drop constraint island_catalog_category_check;
alter table public.island_catalog add constraint island_catalog_category_check
  check (category in ('house', 'garden', 'trees', 'paths', 'lights', 'furniture', 'malaysian', 'water', 'trophies', 'museum'));
alter table public.island_catalog add column achievement text references public.achievements (id);

create or replace function public.place_island_item(p_item text, p_x int, p_y int, p_rot int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public.island_begin(p_rot);
  v_c public.island_catalog;
  v_level int;
  v_row public.island_items;
  v_m record;
begin
  select * into v_c from public.island_catalog where id = p_item;
  if not found then raise exception 'No such item' using errcode = '22023'; end if;
  v_level := coalesce(public.unlock_level('island_item', p_item), 1);
  if public.player_level(v_uid) < v_level then raise exception 'Unlocks at level %', v_level using errcode = 'P0001'; end if;
  if (select count(*) from public.island_items where user_id = v_uid) >= 400 then raise exception 'Too many items' using errcode = 'P0001'; end if;
  -- A boss trophy is free, but only after beating that boss, and each stands once (decision #64).
  if v_c.boss is not null then
    if not exists (select 1 from public.boss_runs where user_id = v_uid and boss_id = v_c.boss and status = 'won') then
      raise exception 'Beat the boss first' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.island_items where user_id = v_uid and item = p_item) then
      raise exception 'You have already placed this trophy' using errcode = 'P0001';
    end if;
  end if;
  -- A museum exhibit is free, but only after its learning milestone (an achievement), and each stands once (#66).
  if v_c.achievement is not null then
    if not exists (select 1 from public.player_achievements where user_id = v_uid and achievement_id = v_c.achievement) then
      raise exception 'Reach the milestone first' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.island_items where user_id = v_uid and item = p_item) then
      raise exception 'You have already placed this exhibit' using errcode = 'P0001';
    end if;
  end if;
  if not public.island_fits(v_uid, p_item, p_x, p_y, p_rot, null) then raise exception 'Doesn''t fit there' using errcode = 'P0001'; end if;
  for v_m in select key as material, (value #>> '{}')::int as amount from jsonb_each(v_c.cost) loop
    if coalesce((select amount from public.player_materials where user_id = v_uid and material = v_m.material), 0) < v_m.amount then
      raise exception 'Not enough materials' using errcode = 'P0001';
    end if;
  end loop;
  update public.player_materials p set amount = p.amount - (v_c.cost ->> p.material)::int
  where p.user_id = v_uid and v_c.cost ? p.material;
  insert into public.island_items (user_id, item, x, y, rot, paid) values (v_uid, p_item, p_x, p_y, p_rot, v_c.cost) returning * into v_row;
  return jsonb_build_object('item', public.island_item_json(v_row), 'materials', public.materials_of(v_uid));
end $$;
