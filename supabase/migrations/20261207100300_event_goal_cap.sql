-- An event goal can't ask for more right answers than there are questions to answer: each question counts once per
-- goal (decision #93), so "20 Fractions questions" with 8 Fractions questions could never be finished.
-- admin_save_event as in 20261207100100_event_admin.sql, plus that check.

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
  if v_item is not null and not exists (select 1 from public.shop_items s where s.id = v_item and s.festival_kind is null and not s.craft_only) then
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
