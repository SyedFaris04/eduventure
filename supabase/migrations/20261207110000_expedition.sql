-- The Lost Treasure Expedition (decision #94): an event kind whose clues lead players across the five islands to dig
-- up five map fragments, then open a vault for the explorer's hat and the treasure_seeker achievement.
-- Clues are content (content/expeditions/*.json → npm run gen:expedition). They hold the answer spots, so players
-- never read these tables; the play and admin functions (later migrations) are the only way in.

create table public.expeditions (
  id text primary key check (id ~ '^[a-z0-9_]{1,40}$'),
  name_en text not null check (char_length(name_en) between 1 and 80),
  name_ms text not null check (char_length(name_ms) between 1 and 80),
  description_en text not null check (char_length(description_en) between 1 and 240),
  description_ms text not null check (char_length(description_ms) between 1 and 240)
);

create table public.expedition_clues (
  expedition text not null references public.expeditions (id) on delete cascade,
  idx int not null check (idx between 1 and 5),
  place text not null check (place ~ '^[a-z_]{1,40}$'),
  x int not null check (x >= 0),
  y int not null check (y >= 0),
  landmark_kind text not null check (landmark_kind in ('prop', 'npc')),
  landmark text not null check (char_length(landmark) between 1 and 40),
  subject_id text not null references public.subjects (id),
  objective text not null check (char_length(objective) between 1 and 400),
  source text not null check (char_length(source) between 1 and 400),
  licence text not null check (char_length(licence) between 1 and 80),
  solution text not null check (char_length(solution) between 1 and 800),
  -- {under13|teen|adult: {en, ms, hint_en, hint_ms}}
  versions jsonb not null check (jsonb_typeof(versions) = 'object'),
  status text not null default 'review' check (status in ('review', 'published')),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  primary key (expedition, idx)
);

-- A fragment a player dug up on one expedition event.
create table public.expedition_finds (
  event_id text not null references public.events (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  idx int not null check (idx between 1 and 5),
  found_at timestamptz not null default now(),
  primary key (event_id, user_id, idx)
);

-- A player's digging on one expedition event: wrong digs on the current clue (for the hint), the last dig (rate
-- limit) and the Malaysia days they dug (for the report's "returned" count).
create table public.expedition_players (
  event_id text not null references public.events (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  wrong int not null default 0 check (wrong >= 0),
  last_dig_at timestamptz,
  dig_days date[] not null default '{}',
  primary key (event_id, user_id)
);

alter table public.expeditions enable row level security;
alter table public.expedition_clues enable row level security;
alter table public.expedition_finds enable row level security;
alter table public.expedition_players enable row level security;
revoke all on public.expeditions, public.expedition_clues, public.expedition_finds, public.expedition_players
  from public, anon, authenticated;

-- An expedition is an event that names its expedition.
alter table public.events drop constraint events_kind_check;
alter table public.events add constraint events_kind_check check (kind in ('festival', 'challenge', 'expedition'));
alter table public.events add column expedition text references public.expeditions (id);
alter table public.events add constraint events_expedition_check check ((kind = 'expedition') = (expedition is not null));

-- Reward-only items: given by an event, never sold.
alter table public.shop_items add column reward_only boolean not null default false;
insert into public.shop_items (id, slot, rarity, price, sort, reward_only) values ('explorer_hat', 'accessory', 'rare', 1, 450, true);

insert into public.achievements (id, category, goal, sort) values ('treasure_seeker', 'exploration', 1, 25);

------------------------------------------------------------------------------------------
-- buy_item (from 20261120100002_festival_stall.sql): refuses reward-only items
------------------------------------------------------------------------------------------
create or replace function public.buy_item(p_item text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_price int;
  v_rarity text;
  v_gold bigint;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select price, rarity into v_price, v_rarity from public.shop_items where id = p_item;
  if v_price is null then raise exception 'No such item' using errcode = '22023'; end if;
  if (select craft_only from public.shop_items where id = p_item) then
    raise exception 'This item is crafted at a camp workbench' using errcode = '22023';
  end if;
  if (select festival_kind is not null from public.shop_items where id = p_item) then
    raise exception 'This item is sold at the festival stall' using errcode = '22023';
  end if;
  if (select reward_only from public.shop_items where id = p_item) then
    raise exception 'This item is a reward' using errcode = '22023';
  end if;
  if not public.unlocked(public.player_level(v_uid), 'shop_tier', v_rarity) then
    raise exception 'Reach level % to buy this item', public.unlock_level('shop_tier', v_rarity) using errcode = '22023';
  end if;

  -- Lock the wallet so two purchases at once cannot both spend the same gold.
  select gold into v_gold from public.player_wallets where user_id = v_uid for update;
  if exists (select 1 from public.player_items where user_id = v_uid and item_id = p_item) then
    raise exception 'You already own this item' using errcode = '22023';
  end if;
  if coalesce(v_gold, 0) < v_price then
    raise exception 'Not enough gold' using errcode = '22023';
  end if;

  update public.player_wallets set gold = gold - v_price where user_id = v_uid returning gold into v_gold;
  insert into public.player_items (user_id, item_id) values (v_uid, p_item);
  insert into public.audit_logs (actor_id, action, target, data) values (v_uid, 'buy_item', p_item, jsonb_build_object('price', v_price));
  return jsonb_build_object('item_id', p_item, 'gold', v_gold);
end $$;

------------------------------------------------------------------------------------------
-- achievement_progress (from 20261129210000_treasure.sql): adds treasure_seeker, an opened expedition vault
------------------------------------------------------------------------------------------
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
  union all select 'treasure_seeker', (select count(*) from public.event_rewards r join public.events e on e.id = r.event_id
                                       where r.user_id = p_user and e.kind = 'expedition')::int
$$;

------------------------------------------------------------------------------------------
-- event_eligible (from 20261207100200_event_play.sql): expeditions have the same audience rules as challenges
------------------------------------------------------------------------------------------
create or replace function public.event_eligible(p_user uuid, e public.events) returns boolean
language sql stable security definer set search_path = '' as $$
  select e.kind in ('challenge', 'expedition') and (
    exists (select 1 from public.festival_previews p where p.user_id = p_user and p.festival_id = e.id)
    or (e.published_at is not null
        and public.player_level(p_user) >= e.min_level
        and (e.max_level is null or public.player_level(p_user) <= e.max_level)
        and (select case when b = 'unknown' then 'under13' else b end
             from public.age_band_for((select birth_year from public.profiles where id = p_user)) b) = any (e.age_bands)
        and (not e.test_only or exists (select 1 from auth.users u where u.id = p_user and u.raw_user_meta_data ->> 'test' = 'true'))))
$$;
