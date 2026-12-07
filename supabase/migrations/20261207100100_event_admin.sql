-- The event system's admin functions (decision #93): save, schedule, preview, end, delete and review events. Admins
-- only; every change is written to audit_logs as the event's history. Spec: docs/superpowers/specs/2026-12-07-event-system-design.md

create index if not exists audit_logs_target_idx on public.audit_logs (target, created_at desc);

-- An event as /admin lists it.
create or replace function public.admin_event_json(p_id text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', e.id, 'kind', e.kind, 'festival_kind', e.festival_kind,
    'name_en', e.name_en, 'name_ms', e.name_ms, 'description_en', e.description_en, 'description_ms', e.description_ms,
    'starts_at', e.starts_at, 'ends_at', e.ends_at, 'published_at', e.published_at, 'ended_early_at', e.ended_early_at,
    'status', public.event_status(e),
    'min_level', e.min_level, 'max_level', e.max_level, 'age_bands', to_jsonb(e.age_bands),
    'reward_xp', e.reward_xp, 'reward_gold', e.reward_gold, 'reward_item', e.reward_item, 'test_only', e.test_only,
    'objectives', coalesce((select jsonb_agg(jsonb_build_object('idx', o.idx, 'kind', o.kind, 'subject_id', o.subject_id,
        'topic', o.topic, 'island_id', o.island_id, 'target', o.target) order by o.idx)
      from public.event_objectives o where o.event_id = e.id), '[]'::jsonb),
    'preview', exists (select 1 from public.festival_previews p where p.user_id = auth.uid() and p.festival_id = e.id))
  from public.events e where e.id = p_id
$$;

-- A goal list in one shape, for comparing and storing: only the fields its kind uses.
create or replace function public.event_goals_norm(p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'kind', o ->> 'kind',
      'subject_id', case when o ->> 'kind' in ('answer_subject', 'answer_topic') then nullif(o ->> 'subject_id', '') end,
      'topic', case when o ->> 'kind' = 'answer_topic' then nullif(btrim(o ->> 'topic'), '') end,
      'island_id', case when o ->> 'kind' = 'defeat_island' then nullif(o ->> 'island_id', '') end,
      'target', (o ->> 'target')::int) order by x.ord), '[]'::jsonb)
  from jsonb_array_elements(coalesce(p, '[]'::jsonb)) with ordinality x (o, ord)
$$;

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
    update public.events set published_at = now() where id = p_id;
    insert into public.audit_logs (actor_id, action, target, data) values (v_uid, 'event.scheduled', 'event:' || p_id, '{}'::jsonb);
  end if;
  return public.admin_event_json(p_id);
end $$;

create or replace function public.admin_end_event(p_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  e public.events;
begin
  if v_uid is null or not public.has_role(array['admin']) then raise exception 'Admins only' using errcode = '42501'; end if;
  select * into e from public.events where id = p_id for update;
  if not found then raise exception 'No such event' using errcode = 'P0002'; end if;
  if e.kind = 'festival' then raise exception 'A festival ends on its dates: change the festival''s dates instead'; end if;
  if public.event_status(e) not in ('live', 'upcoming') then raise exception 'Only a live or upcoming event can be ended'; end if;
  update public.events set ended_early_at = now() where id = p_id;
  insert into public.audit_logs (actor_id, action, target, data) values (v_uid, 'event.ended', 'event:' || p_id, '{}'::jsonb);
  return public.admin_event_json(p_id);
end $$;

create or replace function public.admin_delete_event(p_id text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  e public.events;
begin
  if v_uid is null or not public.has_role(array['admin']) then raise exception 'Admins only' using errcode = '42501'; end if;
  select * into e from public.events where id = p_id for update;
  if not found then raise exception 'No such event' using errcode = 'P0002'; end if;
  if e.kind = 'festival' or e.published_at is not null then raise exception 'Only drafts can be deleted'; end if;
  delete from public.events where id = p_id;
  insert into public.audit_logs (actor_id, action, target, data)
    values (v_uid, 'event.deleted', 'event:' || p_id, jsonb_build_object('name_en', e.name_en));
end $$;

-- The admin sees the event live in their own hub, and their own play counts. null stops the preview.
create or replace function public.admin_preview_event(p_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_old text;
begin
  if v_uid is null or not public.has_role(array['admin']) then raise exception 'Admins only' using errcode = '42501'; end if;
  if p_id is null then
    delete from public.festival_previews where user_id = v_uid returning festival_id into v_old;
    if v_old is not null then
      insert into public.audit_logs (actor_id, action, target, data) values (v_uid, 'event.previewed', 'event:' || v_old, '{"preview": false}');
    end if;
  else
    if not exists (select 1 from public.events where id = p_id) then raise exception 'No such event' using errcode = 'P0002'; end if;
    insert into public.festival_previews (user_id, festival_id) values (v_uid, p_id)
      on conflict (user_id) do update set festival_id = excluded.festival_id;
    insert into public.audit_logs (actor_id, action, target, data) values (v_uid, 'event.previewed', 'event:' || p_id, '{"preview": true}');
  end if;
  return jsonb_build_object('preview', p_id);
end $$;

create or replace function public.admin_events() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.has_role(array['admin']) then raise exception 'Admins only' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(public.admin_event_json(e.id) order by e.starts_at desc, e.id) from public.events e), '[]'::jsonb);
end $$;

-- Players taking part, goals reached, rewards claimed (real players only, unless the event is test-only), and the
-- event's history, newest first.
create or replace function public.admin_event_report(p_id text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  e public.events;
  v_goals int;
begin
  if auth.uid() is null or not public.has_role(array['admin']) then raise exception 'Admins only' using errcode = '42501'; end if;
  select * into e from public.events where id = p_id;
  if not found then raise exception 'No such event' using errcode = 'P0002'; end if;
  select count(*) into v_goals from public.event_objectives where event_id = p_id;
  return (
    with who as (
      select u.id from auth.users u where e.test_only or coalesce(u.raw_user_meta_data ->> 'test', '') <> 'true'
    ), reached as (
      select c.user_id, o.idx
      from public.event_contributions c join public.event_objectives o on o.event_id = c.event_id and o.idx = c.idx
      where c.event_id = p_id and c.user_id in (select id from who)
      group by c.user_id, o.idx, o.target having count(*) >= o.target
    )
    select jsonb_build_object(
      'players', (select count(distinct c.user_id) from public.event_contributions c where c.event_id = p_id and c.user_id in (select id from who)),
      'completed', (select count(*) from (select user_id from reached group by user_id having count(*) = v_goals) x),
      'claimed', (select count(*) from public.event_rewards r where r.event_id = p_id and r.user_id in (select id from who)),
      'objectives', coalesce((select jsonb_agg(jsonb_build_object('idx', o.idx, 'kind', o.kind, 'target', o.target,
          'reached', (select count(*) from reached r where r.idx = o.idx)) order by o.idx)
        from public.event_objectives o where o.event_id = p_id), '[]'::jsonb),
      'history', coalesce((select jsonb_agg(jsonb_build_object('action', a.action, 'at', a.created_at, 'by', a.actor_id, 'data', a.data)
          order by a.created_at desc, a.id desc)
        from public.audit_logs a where a.target = 'event:' || p_id), '[]'::jsonb)));
end $$;

revoke execute on function public.admin_event_json(text), public.event_goals_norm(jsonb) from public, anon, authenticated;
revoke execute on function public.admin_save_event(jsonb), public.admin_schedule_event(text), public.admin_end_event(text),
  public.admin_delete_event(text), public.admin_preview_event(text), public.admin_events(), public.admin_event_report(text)
  from public, anon;
grant execute on function public.admin_save_event(jsonb), public.admin_schedule_event(text), public.admin_end_event(text),
  public.admin_delete_event(text), public.admin_preview_event(text), public.admin_events(), public.admin_event_report(text)
  to authenticated;
