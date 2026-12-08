-- /admin for the Lost Treasure Expedition (decision #94): make, schedule and end an expedition event, and review
-- and publish its clues. A real (not test-only) expedition is scheduled only once every clue is published, and never
-- over another one. Reward-only items (the explorer's hat) can't be a challenge's reward.

-- Raises unless an expedition can run from p_starts to p_ends: every clue published, and no other scheduled real
-- expedition still to finish overlapping it.
create or replace function public.expedition_schedule_check(p_id text, p_expedition text, p_starts timestamptz, p_ends timestamptz)
returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.expedition_clues c where c.expedition = p_expedition)
     or exists (select 1 from public.expedition_clues c where c.expedition = p_expedition and c.status <> 'published') then
    raise exception 'Every clue must be published first';
  end if;
  if exists (select 1 from public.events o
             where o.kind = 'expedition' and o.id <> p_id and o.published_at is not null and not o.test_only
               and least(o.ends_at, coalesce(o.ended_early_at, o.ends_at)) > now()
               and o.starts_at < p_ends and p_starts < least(o.ends_at, coalesce(o.ended_early_at, o.ends_at))) then
    raise exception 'Another expedition is on then';
  end if;
end $$;

------------------------------------------------------------------------------------------
-- admin_save_event (from 20261207100300_event_goal_cap.sql): the expedition branch, and no reward-only rewards
------------------------------------------------------------------------------------------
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

------------------------------------------------------------------------------------------
-- admin_event_json and admin_schedule_event (from 20261207100100_event_admin.sql)
------------------------------------------------------------------------------------------
create or replace function public.admin_event_json(p_id text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', e.id, 'kind', e.kind, 'festival_kind', e.festival_kind,
    'name_en', e.name_en, 'name_ms', e.name_ms, 'description_en', e.description_en, 'description_ms', e.description_ms,
    'starts_at', e.starts_at, 'ends_at', e.ends_at, 'published_at', e.published_at, 'ended_early_at', e.ended_early_at,
    'status', public.event_status(e),
    'min_level', e.min_level, 'max_level', e.max_level, 'age_bands', to_jsonb(e.age_bands),
    'reward_xp', e.reward_xp, 'reward_gold', e.reward_gold, 'reward_item', e.reward_item, 'test_only', e.test_only, 'expedition', e.expedition,
    'objectives', coalesce((select jsonb_agg(jsonb_build_object('idx', o.idx, 'kind', o.kind, 'subject_id', o.subject_id,
        'topic', o.topic, 'island_id', o.island_id, 'target', o.target) order by o.idx)
      from public.event_objectives o where o.event_id = e.id), '[]'::jsonb),
    'preview', exists (select 1 from public.festival_previews p where p.user_id = auth.uid() and p.festival_id = e.id))
  from public.events e where e.id = p_id
$$;

create or replace function public.admin_schedule_event(p_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  e public.events;
begin
  if v_uid is null or not public.has_role(array['admin']) then raise exception 'Admins only' using errcode = '42501'; end if;
  select * into e from public.events where id = p_id for update;
  if not found then raise exception 'No such event' using errcode = 'P0002'; end if;
  if e.kind = 'festival' then raise exception 'A festival is always on its dates'; end if;
  if public.event_status(e) = 'ended' or e.ends_at <= now() then raise exception 'An event that has ended can''t change'; end if;
  if e.published_at is null then
    if e.kind = 'expedition' and not e.test_only then
      perform public.expedition_schedule_check(e.id, e.expedition, e.starts_at, e.ends_at);
    end if;
    update public.events set published_at = now() where id = p_id;
    insert into public.audit_logs (actor_id, action, target, data) values (v_uid, 'event.scheduled', 'event:' || p_id, '{}'::jsonb);
  end if;
  return public.admin_event_json(p_id);
end $$;

------------------------------------------------------------------------------------------
-- Clue review: admins and educators read every clue (answers included); only admins publish one.
------------------------------------------------------------------------------------------
create or replace function public.admin_expedition_clues(p_expedition text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.has_role(array['admin', 'educator']) then raise exception 'Admins only' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(to_jsonb(c) order by c.idx) from public.expedition_clues c where c.expedition = p_expedition), '[]'::jsonb);
end $$;

create or replace function public.admin_publish_clue(p_expedition text, p_idx int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not public.has_role(array['admin']) then raise exception 'Admins only' using errcode = '42501'; end if;
  update public.expedition_clues set status = 'published', reviewed_by = v_uid, reviewed_at = now()
    where expedition = p_expedition and idx = p_idx;
  if not found then raise exception 'No such clue' using errcode = 'P0002'; end if;
  insert into public.audit_logs (actor_id, action, target, data)
    values (v_uid, 'expedition.clue_published', p_expedition, jsonb_build_object('idx', p_idx));
end $$;

revoke execute on function public.expedition_schedule_check(text, text, timestamptz, timestamptz) from public, anon, authenticated;
revoke execute on function public.admin_expedition_clues(text), public.admin_publish_clue(text, int) from public, anon;
grant execute on function public.admin_expedition_clues(text), public.admin_publish_clue(text, int) to authenticated;
