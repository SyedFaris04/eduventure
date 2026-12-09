-- Clean-up after Phases 6 and 7 (the deferred review notes):
-- 1. invite_to_party: a stranger is told only "Only friends can be invited", before any check that would hint they are
--    hidden, banned or waiting for a parent (from 20261208100000_party.sql).
-- 2. my_party: a blocked player's last party lines no longer show to the blocker (from 20261208100200_coop.sql).
-- 3. cancel_coop: Cancel tapped as the 30-second start began the fight takes the leader out of it (from
--    20261208100200_coop.sql).
-- 4. achievement_progress: each notebook's open pages counted once per call (from 20261209100000_lore.sql).

create or replace function public.invite_to_party(p_public_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_to uuid;
  v_party uuid;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if public.friend_reason(v_uid) is not null then raise exception 'You cannot join parties' using errcode = 'P0001'; end if;
  select id into v_to from public.profiles where public_id = p_public_id;
  if v_to is null or v_to = v_uid then raise exception 'No player with that id' using errcode = 'P0001'; end if;
  -- A stranger hears only that they aren't friends, never why else they couldn't join (hidden, banned, waiting for a parent).
  if not public.are_friends(v_uid, v_to) then raise exception 'Only friends can be invited' using errcode = 'P0001'; end if;
  if public.friend_reason(v_to) is not null then raise exception 'That player can''t join parties' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('party-user:' || v_uid::text));

  select party_id into v_party from public.party_members where user_id = v_uid;
  if v_party is not null then
    update public.party_members set last_seen = now() where user_id = v_uid;
    perform public.party_move_on(v_party);
    select party_id into v_party from public.party_members where user_id = v_uid;
  end if;
  if v_party is not null and exists (select 1 from public.party_members where party_id = v_party and user_id = v_to) then
    raise exception 'Already in your party' using errcode = 'P0001';
  end if;
  if not public.are_friends(v_uid, v_to) or public.blocked_between(v_uid, v_to)
     or exists (select 1 from public.party_members m where m.party_id = v_party
                and (not public.are_friends(m.user_id, v_to) or public.blocked_between(m.user_id, v_to))) then
    raise exception 'Only friends can be invited' using errcode = 'P0001';
  end if;
  if (select count(*) from public.party_members where party_id = v_party) >= 4 then
    raise exception 'This party is full' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.party_invites where from_user = v_uid and to_user = v_to and status = 'waiting'
             and created_at > now() - interval '2 minutes') then
    raise exception 'Already invited' using errcode = 'P0001';
  end if;
  if (select count(*) from public.party_invites where from_user = v_uid and created_at >= public.party_day_start()) >= 20 then
    raise exception 'Too many invitations today' using errcode = 'P0001';
  end if;

  if v_party is null then
    insert into public.parties (leader) values (v_uid) returning id into v_party;
    insert into public.party_members (user_id, party_id) values (v_uid, v_party);
  end if;
  insert into public.party_invites (party_id, from_user, to_user) values (v_party, v_uid, v_to);
end $$;

create or replace function public.my_party(p_place text default null, p_slot int default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_party uuid;
  v_leader uuid;
  v_party_json jsonb := null;
  v_open uuid;
  v_fight public.coop_fights;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select party_id into v_party from public.party_members where user_id = v_uid;
  if v_party is not null then
    update public.party_members set last_seen = now(),
      place = case when p_place in ('greenhaven', 'science_island', 'mathematics_mountains', 'technology_city', 'language_kingdom') then p_place end,
      slot = case when p_slot between 0 and 49 then p_slot end
    where user_id = v_uid;
    perform public.party_move_on(v_party);
    select party_id into v_party from public.party_members where user_id = v_uid;
  end if;
  if v_party is not null then
    for v_open in select id from public.coop_fights where party_id = v_party and status in ('forming', 'active') loop
      perform public.coop_move_on(v_open);
    end loop;
    select * into v_fight from public.coop_fights where party_id = v_party and status in ('forming', 'active') limit 1;
    select leader into v_leader from public.parties where id = v_party;
    v_party_json := jsonb_build_object(
      'id', v_party,
      'can_say', public.chat_level(v_uid) <> 'none',
      'fight', case when v_fight.id is not null then jsonb_build_object(
        'id', v_fight.id, 'boss_id', v_fight.boss_id, 'status', v_fight.status,
        'forming_until', v_fight.created_at + interval '30 seconds',
        'joined', exists (select 1 from public.boss_runs r where r.coop_fight = v_fight.id and r.user_id = v_uid),
        'leader', v_fight.leader = v_uid) end,
      'members', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'public_id', p.public_id,
          'name', case when c.name is not null and public.name_ok(c.name) then c.name end,
          'appearance', c.appearance,
          'leader', m.user_id = v_leader,
          'online', m.last_seen > now() - interval '30 seconds',
          'place', m.place,
          'slot', m.slot,
          'you', m.user_id = v_uid) order by m.joined_at, m.user_id), '[]'::jsonb)
        from public.party_members m
        join public.profiles p on p.id = m.user_id
        left join public.characters c on c.user_id = m.user_id
        where m.party_id = v_party),
      'lines', case when public.chat_level(v_uid) = 'none' then '[]'::jsonb else (
        select coalesce(jsonb_agg(jsonb_build_object(
          'public_id', l.public_id, 'name', l.name, 'line', l.line, 'at', l.created_at) order by l.created_at desc), '[]'::jsonb)
        from (
          select p.public_id, case when c.name is not null and public.name_ok(c.name) then c.name end as name, pl.line, pl.created_at
          from public.party_lines pl
          join public.profiles p on p.id = pl.user_id
          left join public.characters c on c.user_id = pl.user_id
          where pl.party_id = v_party and pl.created_at > now() - interval '1 day'
            and not public.blocked_between(v_uid, pl.user_id)
          order by pl.created_at desc
          limit 5) l) end);
  end if;
  return jsonb_build_object(
    'party', v_party_json,
    'invites', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'invite_id', i.id,
        'from', jsonb_build_object('public_id', p.public_id, 'name', case when c.name is not null and public.name_ok(c.name) then c.name end),
        'expires_at', i.created_at + interval '2 minutes') order by i.created_at), '[]'::jsonb)
      from public.party_invites i
      join public.profiles p on p.id = i.from_user
      left join public.characters c on c.user_id = i.from_user
      where i.to_user = v_uid and i.status = 'waiting' and i.party_id is not null and i.created_at > now() - interval '2 minutes'));
end $$;

create or replace function public.cancel_coop(p_fight uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if not exists (select 1 from public.coop_fights where id = p_fight and leader = auth.uid()) then
    raise exception 'Fight not found' using errcode = 'P0002';
  end if;
  -- A forming fight is called off. Cancel tapped just as the 30-second start began it: the leader leaves (out, keeping
  -- their share) and the fight goes on for the others, instead of the leader staying in it unseen.
  if exists (select 1 from public.coop_fights where id = p_fight and status in ('forming', 'active')) then
    perform public.coop_leave(auth.uid(), p_fight);
  end if;
end $$;

create or replace function public.achievement_progress(p_user uuid) returns table (id text, progress int)
language sql stable security definer set search_path = '' as $$
  with done as (select quest_id from public.story_progress where user_id = p_user and completed_at is not null),
       wins as (select monster_id from public.encounters where user_id = p_user and status = 'won'),
       mastered as (select subject_id from public.topic_mastery
                    where user_id = p_user and mastery >= 0.85 and attempts >= 6 and strength_days >= 7),
       -- Each notebook's open pages, counted once per call (they were counted twice: per book and for Lore Keeper).
       lore as materialized (select b.id, public.lore_pages_open(p_user, b.id) as n from public.lore_books b)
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
  union all select 'notebook_greenhaven', coalesce((select n from lore where id = 'greenhaven'), 0)
  union all select 'notebook_science', coalesce((select n from lore where id = 'science_island'), 0)
  union all select 'notebook_maths', coalesce((select n from lore where id = 'mathematics_mountains'), 0)
  union all select 'notebook_tech', coalesce((select n from lore where id = 'technology_city'), 0)
  union all select 'notebook_language', coalesce((select n from lore where id = 'language_kingdom'), 0)
  union all select 'lore_keeper', (select count(*) from lore where n = 5)::int
  union all select 'better_together', (select count(*) from public.boss_runs where user_id = p_user and coop_fight is not null and status = 'won')::int
$$;
