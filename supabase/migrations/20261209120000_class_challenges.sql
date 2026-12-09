-- Class challenges (Phase 8, decision #97): a teacher's challenge for one class is an event with kind 'class' and the
-- class's id. Its members (parent-approved to join) take part while the class is kept; a shared objective (a class
-- goal) counts the class's right answers together and pays a student only with at least 3 of their own; one class
-- challenge reward a week per student; a student who left can't claim. Class challenges stay out of /admin's events.
-- Re-creates events_on_for, event_for_player and claim_event_reward (20261207100200_event_play.sql), event_eligible
-- (20261207110000_expedition.sql), my_events (20261207110200_expedition_play.sql), admin_events
-- (20261207100100_event_admin.sql) and admin_save_event (20261207110100_expedition_admin.sql).

alter table public.events drop constraint events_kind_check;
alter table public.events add constraint events_kind_check check (kind in ('festival', 'challenge', 'expedition', 'class'));
alter table public.events add column class_id uuid references public.classes (id) on delete cascade;
alter table public.events add constraint events_class_check check ((kind = 'class') = (class_id is not null));
create index events_class on public.events (class_id) where class_id is not null;
alter table public.event_objectives add column shared boolean not null default false;

create or replace function public.events_on_for(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.events e where e.kind in ('challenge', 'class') and e.published_at is not null and e.ended_early_at is null
                   and e.starts_at <= now() and now() < e.ends_at)
      or exists (select 1 from public.festival_previews p join public.events e on e.id = p.festival_id
                 where p.user_id = p_user and e.kind = 'challenge')
$$;

create or replace function public.event_eligible(p_user uuid, e public.events) returns boolean
language sql stable security definer set search_path = '' as $$
  select (e.kind in ('challenge', 'expedition') and (
    exists (select 1 from public.festival_previews p where p.user_id = p_user and p.festival_id = e.id)
    or (e.published_at is not null
        and public.player_level(p_user) >= e.min_level
        and (e.max_level is null or public.player_level(p_user) <= e.max_level)
        and (select case when b = 'unknown' then 'under13' else b end
             from public.age_band_for((select birth_year from public.profiles where id = p_user)) b) = any (e.age_bands)
        and (not e.test_only or exists (select 1 from auth.users u where u.id = p_user and u.raw_user_meta_data ->> 'test' = 'true')))))
    -- A class challenge: the members of its class (parent-approved to join, decision #35), while the class is kept.
    or (e.kind = 'class' and e.published_at is not null
        and exists (select 1 from public.class_members m join public.classes c on c.id = m.class_id
                    where m.class_id = e.class_id and m.student_id = p_user and c.archived_at is null))
$$;

create or replace function public.event_for_player(p_user uuid, e public.events, p_ms boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  with goals as (
    select o.idx, o.kind, o.subject_id, o.topic, o.island_id, o.target, o.shared,
           -- A class goal (shared) counts the whole class's right answers; the player's own count is "mine".
           case when o.shared then (select count(*) from public.event_contributions c where c.event_id = e.id and c.idx = o.idx)::int
                else (select count(*) from public.event_contributions c where c.event_id = e.id and c.user_id = p_user and c.idx = o.idx)::int end as progress,
           (select count(*) from public.event_contributions c where c.event_id = e.id and c.user_id = p_user and c.idx = o.idx)::int as mine,
           case when o.shared then (select count(distinct c.user_id) from public.event_contributions c where c.event_id = e.id and c.idx = o.idx)::int end as helpers
    from public.event_objectives o where o.event_id = e.id
  ), state as (
    -- A class goal pays a student only with at least 3 of their own right answers towards it.
    select coalesce(bool_and(g.progress >= g.target and (not g.shared or g.mine >= 3)), false) as complete,
           exists (select 1 from public.event_rewards r where r.event_id = e.id and r.user_id = p_user) as claimed,
           exists (select 1 from public.festival_previews p where p.user_id = p_user and p.festival_id = e.id) as preview,
           -- One class challenge reward a week: when the last one's week ends.
           case when e.kind = 'class' then (select max(r.claimed_at) + interval '7 days' from public.event_rewards r join public.events x on x.id = r.event_id
                                            where r.user_id = p_user and x.kind = 'class' and r.event_id <> e.id) end as cap_until
    from goals g
  )
  select jsonb_build_object(
    'id', e.id, 'kind', case when e.kind = 'class' then 'class' else 'challenge' end,
    'class_name', case when e.kind = 'class' then (select c.name from public.classes c where c.id = e.class_id) end,
    'name', case when p_ms then e.name_ms else e.name_en end,
    'description', case when p_ms then e.description_ms else e.description_en end,
    'starts_at', e.starts_at, 'ends_at', least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)),
    'status', case when s.preview then 'live' else public.event_status(e) end,
    'objectives', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('idx', g.idx, 'kind', g.kind, 'subject', g.subject_id, 'topic', g.topic,
        'island', g.island_id, 'target', g.target, 'progress', least(g.progress, g.target),
        'shared', case when g.shared then true end, 'mine', case when e.kind = 'class' then g.mine end, 'helpers', g.helpers)) order by g.idx) from goals g), '[]'::jsonb),
    'reward', jsonb_build_object('xp', e.reward_xp, 'gold', e.reward_gold, 'item', e.reward_item),
    'complete', s.complete, 'claimed', s.claimed,
    'can_claim', s.complete and not s.claimed and e.published_at is not null
                 and now() < least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) + interval '7 days'
                 and (e.kind <> 'class' or (public.event_eligible(p_user, e) and (s.cap_until is null or s.cap_until <= now()))),
    'claim_after', case when s.cap_until > now() then s.cap_until end,
    'preview', s.preview)
  from state s
$$;

create or replace function public.claim_event_reward(p_event text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  e public.events;
  v_ev jsonb;
  v_old int;
  v_level int;
  v_xp bigint;
  v_gold bigint;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select * into e from public.events where id = p_event;
  if not found or e.kind not in ('challenge', 'class') or e.published_at is null
     or (e.test_only and not exists (select 1 from auth.users u where u.id = v_uid and u.raw_user_meta_data ->> 'test' = 'true')) then
    raise exception 'Not your event' using errcode = 'P0001';
  end if;
  -- Serialises claims by one player on one event; the primary key is the final guard.
  perform pg_advisory_xact_lock(hashtext('event_reward:' || p_event || ':' || v_uid));
  if e.kind = 'class' then
    -- A class challenge: only a member of its class claims, and one class reward a week (across all their classes).
    if not public.event_eligible(v_uid, e) then raise exception 'Not your event' using errcode = 'P0001'; end if;
    perform pg_advisory_xact_lock(hashtext('class_reward:' || v_uid));
    if exists (select 1 from public.event_rewards r join public.events x on x.id = r.event_id
               where r.user_id = v_uid and x.kind = 'class' and r.event_id <> p_event and r.claimed_at > now() - interval '7 days') then
      raise exception 'One class challenge reward a week' using errcode = 'P0001';
    end if;
  end if;
  if exists (select 1 from public.event_rewards where event_id = p_event and user_id = v_uid) then
    raise exception 'Reward already claimed' using errcode = 'P0001';
  end if;
  if now() >= least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) + interval '7 days' then
    raise exception 'This event is over' using errcode = 'P0001';
  end if;
  v_ev := public.event_for_player(v_uid, e, false);
  -- Contributions only count while a player can take part, so a finished event is theirs even if they have since
  -- levelled past it.
  if not (v_ev ->> 'complete')::boolean then
    if not public.event_eligible(v_uid, e) then raise exception 'Not your event' using errcode = 'P0001'; end if;
    raise exception 'Not finished yet' using errcode = 'P0001';
  end if;

  insert into public.event_rewards (event_id, user_id, xp, gold, item) values (p_event, v_uid, e.reward_xp, e.reward_gold, e.reward_item);
  select level into v_old from public.player_xp where user_id = v_uid;
  update public.player_xp set xp = xp + e.reward_xp, level = public.level_for_xp(xp + e.reward_xp)
    where user_id = v_uid returning xp, level into v_xp, v_level;
  update public.player_wallets set gold = gold + e.reward_gold where user_id = v_uid returning gold into v_gold;
  if e.reward_item is not null then
    insert into public.player_items (user_id, item_id) values (v_uid, e.reward_item) on conflict do nothing;
  end if;
  return jsonb_build_object('xp', e.reward_xp, 'gold', e.reward_gold, 'item', e.reward_item,
    'totals', jsonb_build_object('xp', v_xp, 'level', v_level, 'gold', v_gold), 'leveled_up', v_level > v_old);
end $$;

create or replace function public.my_events(p_lang text default 'en') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_ms boolean;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_ms := p_lang = 'ms';
  return jsonb_build_object(
    'live', coalesce((select jsonb_agg(x.j order by x.starts_at) from (
        select public.event_item(v_uid, e, v_ms) j, e.starts_at from public.events e
        -- A class challenge shows only to its class's current members; other events also to whoever took part.
        where (public.event_eligible(v_uid, e) or (e.kind <> 'class' and public.event_played(v_uid, e)))
          and (public.event_status(e) = 'live' or exists (select 1 from public.festival_previews p where p.user_id = v_uid and p.festival_id = e.id))
        union all
        select jsonb_build_object('id', e.id, 'kind', 'festival', 'festival_kind', e.festival_kind, 'starts_at', e.starts_at, 'ends_at', e.ends_at,
                 'status', 'live', 'preview', exists (select 1 from public.festival_previews p where p.user_id = v_uid and p.festival_id = e.id)),
               e.starts_at
        from public.active_festivals(v_uid) a join public.events e on e.id = a.id) x), '[]'::jsonb),
    'upcoming', coalesce((select jsonb_agg(x.j order by x.starts_at) from (
        select case when e.kind = 'festival'
                 then jsonb_build_object('id', e.id, 'kind', 'festival', 'festival_kind', e.festival_kind, 'starts_at', e.starts_at,
                        'ends_at', e.ends_at, 'status', 'upcoming', 'preview', false)
                 else public.event_item(v_uid, e, v_ms) end j, e.starts_at
        from public.events e
        where public.event_status(e) = 'upcoming'
          and not exists (select 1 from public.festival_previews p where p.user_id = v_uid and p.festival_id = e.id)
          and (e.kind = 'festival' or public.event_eligible(v_uid, e))
        order by e.starts_at limit 3) x), '[]'::jsonb),
    'past', coalesce((select jsonb_agg(x.j order by x.ended desc) from (
        select public.event_item(v_uid, e, v_ms) j, least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) ended
        from public.events e
        where e.kind in ('challenge', 'expedition', 'class') and public.event_status(e) = 'ended'
          and not exists (select 1 from public.festival_previews p where p.user_id = v_uid and p.festival_id = e.id)
          and public.event_played(v_uid, e)
        order by 2 desc limit 10) x), '[]'::jsonb));
end $$;

create or replace function public.admin_events() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.has_role(array['admin']) then raise exception 'Admins only' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(public.admin_event_json(e.id) order by e.starts_at desc, e.id) from public.events e where e.kind <> 'class'), '[]'::jsonb);
end $$;

create or replace function public.admin_save_event(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_id text := p ->> 'id';
  e public.events;
  v_new boolean;
  v_status text;
  v_starts timestamptz;
  v_ends timestamptz;
  v_goals jsonb;
  v_old_goals jsonb;
  g jsonb;
  v_xp int;
  v_gold int;
  v_item text;
  v_min int;
  v_max int;
  v_bands text[];
  v_test boolean;
  v_names text[];
  v_questions int;
begin
  if v_uid is null or not public.has_role(array['admin']) then raise exception 'Admins only' using errcode = '42501'; end if;
  -- A teacher's class challenge isn't the owner's to edit here (it isn't listed in /admin either).
  if exists (select 1 from public.events where id = p ->> 'id' and kind = 'class') then raise exception 'That is a class challenge'; end if;
  if v_id is null or v_id !~ '^[a-z0-9_]{1,40}$' then raise exception 'An event id is 1 to 40 lowercase letters, digits or _'; end if;
  select * into e from public.events where id = v_id for update;
  v_new := not found;
  if not v_new then
    v_status := public.event_status(e);
    if v_status = 'ended' then raise exception 'An event that has ended can''t change'; end if;
  end if;

  v_starts := coalesce((p ->> 'starts_at')::timestamptz, e.starts_at);
  v_ends := coalesce((p ->> 'ends_at')::timestamptz, e.ends_at);
  if v_starts is null or v_ends is null then raise exception 'Choose a start and an end'; end if;
  if v_ends <= v_starts then raise exception 'The end must be after the start'; end if;

  -- A festival: only its dates (its missions move with its start, through festival_moved).
  if e.kind = 'festival' then
    update public.events set starts_at = v_starts, ends_at = v_ends where id = v_id;
    insert into public.audit_logs (actor_id, action, target, data)
      values (v_uid, 'event.edited', 'event:' || v_id, jsonb_build_object('starts_at', v_starts, 'ends_at', v_ends));
    return public.admin_event_json(v_id);
  end if;

  -- An expedition: its names come from its expedition; only its dates and who can take part are set here.
  if coalesce(e.kind, p ->> 'kind') = 'expedition' then
    if v_new and not exists (select 1 from public.expeditions x where x.id = p ->> 'expedition') then
      raise exception 'Unknown expedition';
    end if;
    v_min := coalesce((p ->> 'min_level')::int, e.min_level, 1);
    v_max := case when p ? 'max_level' then (p ->> 'max_level')::int else e.max_level end;
    v_bands := case when p ? 'age_bands' then array(select jsonb_array_elements_text(p -> 'age_bands'))
                    else coalesce(e.age_bands, '{under13,teen,adult}') end;
    v_test := coalesce((p ->> 'test_only')::boolean, e.test_only, false);
    if v_min < 1 or (v_max is not null and v_max < v_min) then raise exception 'Check the levels'; end if;
    if cardinality(v_bands) = 0 or not v_bands <@ array['under13', 'teen', 'adult'] then raise exception 'Choose at least one age group'; end if;
    if v_status = 'live' and (v_starts <> e.starts_at or v_min <> e.min_level or v_max is distinct from e.max_level
                              or v_bands <> e.age_bands or v_test <> e.test_only) then
      raise exception 'A live expedition''s start and who can take part can''t change';
    end if;
    -- A scheduled real expedition keeps every clue published and never runs over another one.
    if not v_new and e.published_at is not null and not v_test then
      perform public.expedition_schedule_check(v_id, e.expedition, v_starts, v_ends);
    end if;
    if v_new then
      insert into public.events (id, kind, expedition, name_en, name_ms, description_en, description_ms, starts_at, ends_at,
                                 min_level, max_level, age_bands, test_only, created_by)
      select v_id, 'expedition', x.id, x.name_en, x.name_ms, x.description_en, x.description_ms, v_starts, v_ends,
             v_min, v_max, v_bands, v_test, v_uid
      from public.expeditions x where x.id = p ->> 'expedition';
    else
      update public.events set starts_at = v_starts, ends_at = v_ends, min_level = v_min, max_level = v_max, age_bands = v_bands,
        test_only = v_test
      where id = v_id;
    end if;
    insert into public.audit_logs (actor_id, action, target, data)
      values (v_uid, case when v_new then 'event.created' else 'event.edited' end, 'event:' || v_id, p);
    return public.admin_event_json(v_id);
  end if;

  v_names := array[coalesce(p ->> 'name_en', e.name_en), coalesce(p ->> 'name_ms', e.name_ms),
                   coalesce(p ->> 'description_en', e.description_en), coalesce(p ->> 'description_ms', e.description_ms)];
  if exists (select 1 from unnest(v_names) s where coalesce(btrim(s), '') = '') then
    raise exception 'Give the event a name and a description in English and Malay';
  end if;
  if char_length(v_names[1]) > 80 or char_length(v_names[2]) > 80 or char_length(v_names[3]) > 240 or char_length(v_names[4]) > 240 then
    raise exception 'A name is up to 80 characters and a description up to 240';
  end if;

  v_xp := coalesce((p ->> 'reward_xp')::int, e.reward_xp, 0);
  v_gold := coalesce((p ->> 'reward_gold')::int, e.reward_gold, 0);
  v_item := case when p ? 'reward_item' then nullif(p ->> 'reward_item', '') else e.reward_item end;
  v_min := coalesce((p ->> 'min_level')::int, e.min_level, 1);
  v_max := case when p ? 'max_level' then (p ->> 'max_level')::int else e.max_level end;
  v_bands := case when p ? 'age_bands' then array(select jsonb_array_elements_text(p -> 'age_bands'))
                  else coalesce(e.age_bands, '{under13,teen,adult}') end;
  v_test := coalesce((p ->> 'test_only')::boolean, e.test_only, false);
  v_old_goals := public.event_goals_norm((select jsonb_agg(to_jsonb(o) order by o.idx) from public.event_objectives o where o.event_id = v_id));
  v_goals := case when p ? 'objectives' then public.event_goals_norm(p -> 'objectives') else v_old_goals end;

  if jsonb_array_length(v_goals) > 3 then raise exception 'At most 3 goals'; end if;
  if jsonb_array_length(v_goals) = 0 then raise exception 'Add at least one goal'; end if;
  if v_xp not between 0 and 300 or v_gold not between 0 and 150 then raise exception 'Rewards are capped at 300 XP and 150 gold'; end if;
  if v_item is not null and not exists (select 1 from public.shop_items s where s.id = v_item and s.festival_kind is null and not s.craft_only and not s.reward_only) then
    raise exception 'That item can''t be a reward';
  end if;
  if v_min < 1 or (v_max is not null and v_max < v_min) then raise exception 'Check the levels'; end if;
  if cardinality(v_bands) = 0 or not v_bands <@ array['under13', 'teen', 'adult'] then raise exception 'Choose at least one age group'; end if;
  for g in select * from jsonb_array_elements(v_goals) loop
    if g ->> 'kind' is null or g ->> 'kind' not in ('answer_correct', 'answer_subject', 'answer_topic', 'defeat_monsters',
                                                    'defeat_island', 'harvest', 'lesson', 'story_quest') then
      raise exception 'Unknown goal';
    end if;
    if (g ->> 'target')::int is null or (g ->> 'target')::int not between 1 and 200 then raise exception 'A goal''s target is 1 to 200'; end if;
    if (g ->> 'kind' in ('answer_subject', 'answer_topic') and not exists (
          select 1 from jsonb_array_elements(public.quest_catalog()) c
          where c ->> 'subject' = g ->> 'subject_id' and (g ->> 'kind' = 'answer_subject' or c ->> 'topic' = g ->> 'topic')))
       or (g ->> 'kind' = 'defeat_island' and not exists (select 1 from public.monsters m where m.island_id = g ->> 'island_id')) then
      raise exception 'That goal can''t be done';
    end if;
    -- Each question counts once per goal, so a goal can't ask for more right answers than there are questions.
    if g ->> 'kind' in ('answer_correct', 'answer_subject', 'answer_topic') then
      select coalesce(sum((c ->> 'questions')::int), 0) into v_questions from jsonb_array_elements(public.quest_catalog()) c
      where (g ->> 'kind' = 'answer_correct' or c ->> 'subject' = g ->> 'subject_id') and (g ->> 'kind' <> 'answer_topic' or c ->> 'topic' = g ->> 'topic');
      if (g ->> 'target')::int > v_questions then
        raise exception 'Only % questions there: a target can be % at most', v_questions, v_questions;
      end if;
    end if;
  end loop;

  -- Once live, only the end (and the wording) can change.
  if v_status = 'live' then
    if v_goals <> v_old_goals or v_xp <> e.reward_xp or v_gold <> e.reward_gold or v_item is distinct from e.reward_item then
      raise exception 'A live event''s goals and rewards can''t change';
    end if;
    if v_starts <> e.starts_at or v_min <> e.min_level or v_max is distinct from e.max_level or v_bands <> e.age_bands or v_test <> e.test_only then
      raise exception 'A live event''s start and who can take part can''t change';
    end if;
  end if;

  if v_new then
    insert into public.events (id, kind, name_en, name_ms, description_en, description_ms, starts_at, ends_at, min_level, max_level,
                               age_bands, reward_xp, reward_gold, reward_item, test_only, created_by)
    values (v_id, 'challenge', btrim(v_names[1]), btrim(v_names[2]), btrim(v_names[3]), btrim(v_names[4]), v_starts, v_ends, v_min, v_max,
            v_bands, v_xp, v_gold, v_item, v_test, v_uid);
  else
    update public.events set name_en = btrim(v_names[1]), name_ms = btrim(v_names[2]), description_en = btrim(v_names[3]),
      description_ms = btrim(v_names[4]), starts_at = v_starts, ends_at = v_ends, min_level = v_min, max_level = v_max,
      age_bands = v_bands, reward_xp = v_xp, reward_gold = v_gold, reward_item = v_item, test_only = v_test
    where id = v_id;
  end if;
  if v_new or v_goals <> v_old_goals then
    delete from public.event_objectives where event_id = v_id;
    insert into public.event_objectives (event_id, idx, kind, subject_id, topic, island_id, target)
    select v_id, x.ord, o ->> 'kind', o ->> 'subject_id', o ->> 'topic', o ->> 'island_id', (o ->> 'target')::int
    from jsonb_array_elements(v_goals) with ordinality x (o, ord);
  end if;

  insert into public.audit_logs (actor_id, action, target, data)
    values (v_uid, case when v_new then 'event.created' else 'event.edited' end, 'event:' || v_id, p);
  return public.admin_event_json(v_id);
end $$;
