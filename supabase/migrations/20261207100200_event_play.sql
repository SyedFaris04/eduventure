-- The event system's play side (decision #93): who can take part, counting from the game's own records (once per
-- source), the Event Hub's list and the capped reward. No game function changes: triggers feed event_contributions.
-- Spec: docs/superpowers/specs/2026-12-07-event-system-design.md

-- Can this player take part? An admin's preview always shows (and counts) the previewed event for them.
create or replace function public.event_eligible(p_user uuid, e public.events) returns boolean
language sql stable security definer set search_path = '' as $$
  select e.kind = 'challenge' and (
    exists (select 1 from public.festival_previews p where p.user_id = p_user and p.festival_id = e.id)
    or (e.published_at is not null
        and public.player_level(p_user) >= e.min_level
        and (e.max_level is null or public.player_level(p_user) <= e.max_level)
        and (select case when b = 'unknown' then 'under13' else b end
             from public.age_band_for((select birth_year from public.profiles where id = p_user)) b) = any (e.age_bands)
        and (not e.test_only or exists (select 1 from auth.users u where u.id = p_user and u.raw_user_meta_data ->> 'test' = 'true'))))
$$;

-- Is any challenge on for this player right now (published and live, or previewed)? The triggers' cheap first check.
create or replace function public.events_on_for(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.events e where e.kind = 'challenge' and e.published_at is not null and e.ended_early_at is null
                   and e.starts_at <= now() and now() < e.ends_at)
      or exists (select 1 from public.festival_previews p join public.events e on e.id = p.festival_id
                 where p.user_id = p_user and e.kind = 'challenge')
$$;

-- One action, counted for every matching goal of every challenge on for this player. A source counts once per goal.
create or replace function public.event_count(p_user uuid, p_kind text, p_subject text, p_topic text, p_island text, p_source text)
returns void
language sql security definer set search_path = '' as $$
  insert into public.event_contributions (event_id, user_id, idx, source)
  select o.event_id, p_user, o.idx, p_source
  from public.events e join public.event_objectives o on o.event_id = e.id
  where o.kind = p_kind
    and (o.subject_id is null or o.subject_id = p_subject)
    and (o.topic is null or o.topic = p_topic)
    and (o.island_id is null or o.island_id = p_island)
    and (public.event_status(e) = 'live'
         or exists (select 1 from public.festival_previews p where p.user_id = p_user and p.festival_id = e.id))
    and public.event_eligible(p_user, e)
  on conflict do nothing
$$;

create or replace function public.event_on_answer() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_subject text;
  v_topic text;
begin
  if not public.events_on_for(new.user_id) then return null; end if;
  select subject_id, topic into v_subject, v_topic from public.questions where id = new.question_id;
  perform public.event_count(new.user_id, 'answer_correct', null, null, null, 'q:' || new.question_id);
  perform public.event_count(new.user_id, 'answer_subject', v_subject, null, null, 'q:' || new.question_id);
  perform public.event_count(new.user_id, 'answer_topic', v_subject, v_topic, null, 'q:' || new.question_id);
  return null;
end $$;

create or replace function public.event_on_win() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.events_on_for(new.user_id) then return null; end if;
  perform public.event_count(new.user_id, 'defeat_monsters', null, null, null, 'b:' || new.id);
  perform public.event_count(new.user_id, 'defeat_island', null, null, (select island_id from public.monsters where id = new.monster_id), 'b:' || new.id);
  return null;
end $$;

create or replace function public.event_on_harvest() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.events_on_for(new.user_id) then return null; end if;
  perform public.event_count(new.user_id, 'harvest', null, null, null, 'h:' || new.place || ':' || new.x || ':' || new.y || ':' || new.ready_at);
  return null;
end $$;

create or replace function public.event_on_lesson() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.events_on_for(new.user_id) then return null; end if;
  perform public.event_count(new.user_id, 'lesson', null, null, null, 'l:' || new.lesson_id);
  return null;
end $$;

create or replace function public.event_on_quest() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.events_on_for(new.user_id) then return null; end if;
  perform public.event_count(new.user_id, 'story_quest', null, null, null, 's:' || new.quest_id);
  return null;
end $$;

create trigger event_on_answer after insert on public.question_attempts
  for each row when (new.correct) execute function public.event_on_answer();
create trigger event_on_win after update of status on public.encounters
  for each row when (new.status = 'won' and old.status is distinct from 'won') execute function public.event_on_win();
create trigger event_on_harvest after insert or update of ready_at on public.harvest_cooldowns
  for each row execute function public.event_on_harvest();
create trigger event_on_lesson_done after update of status on public.lesson_attempts
  for each row when (new.status = 'completed' and old.status is distinct from 'completed') execute function public.event_on_lesson();
create trigger event_on_lesson_new after insert on public.lesson_attempts
  for each row when (new.status = 'completed') execute function public.event_on_lesson();
create trigger event_on_quest_done after update of completed_at on public.story_progress
  for each row when (new.completed_at is not null and old.completed_at is null) execute function public.event_on_quest();
create trigger event_on_quest_new after insert on public.story_progress
  for each row when (new.completed_at is not null) execute function public.event_on_quest();

-- A challenge as the player sees it: goals with progress, the reward, and whether it can be claimed (complete, not
-- claimed, published, and until 7 days after its end).
create or replace function public.event_for_player(p_user uuid, e public.events, p_ms boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  with goals as (
    select o.idx, o.kind, o.subject_id, o.topic, o.island_id, o.target,
           (select count(*) from public.event_contributions c where c.event_id = e.id and c.user_id = p_user and c.idx = o.idx)::int as progress
    from public.event_objectives o where o.event_id = e.id
  ), state as (
    select coalesce(bool_and(g.progress >= g.target), false) as complete,
           exists (select 1 from public.event_rewards r where r.event_id = e.id and r.user_id = p_user) as claimed,
           exists (select 1 from public.festival_previews p where p.user_id = p_user and p.festival_id = e.id) as preview
    from goals g
  )
  select jsonb_build_object(
    'id', e.id, 'kind', 'challenge',
    'name', case when p_ms then e.name_ms else e.name_en end,
    'description', case when p_ms then e.description_ms else e.description_en end,
    'starts_at', e.starts_at, 'ends_at', least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)),
    'status', case when s.preview then 'live' else public.event_status(e) end,
    'objectives', coalesce((select jsonb_agg(jsonb_build_object('idx', g.idx, 'kind', g.kind, 'subject', g.subject_id, 'topic', g.topic,
        'island', g.island_id, 'target', g.target, 'progress', least(g.progress, g.target)) order by g.idx) from goals g), '[]'::jsonb),
    'reward', jsonb_build_object('xp', e.reward_xp, 'gold', e.reward_gold, 'item', e.reward_item),
    'complete', s.complete, 'claimed', s.claimed,
    'can_claim', s.complete and not s.claimed and e.published_at is not null
                 and now() < least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) + interval '7 days',
    'preview', s.preview)
  from state s
$$;

-- The Event Hub: live and upcoming events this player can take part in (festivals too), and their own past
-- challenges (most recent 10). Names and descriptions in Malay for Malay players, else English.
create or replace function public.my_events() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_ms boolean;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_ms := coalesce((select language = 'ms' from public.user_settings where user_id = v_uid), false);
  return jsonb_build_object(
    'live', coalesce((select jsonb_agg(x.j order by x.starts_at) from (
        select public.event_for_player(v_uid, e, v_ms) j, e.starts_at from public.events e
        where public.event_eligible(v_uid, e)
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
                 else public.event_for_player(v_uid, e, v_ms) end j, e.starts_at
        from public.events e
        where public.event_status(e) = 'upcoming'
          and not exists (select 1 from public.festival_previews p where p.user_id = v_uid and p.festival_id = e.id)
          and (e.kind = 'festival' or public.event_eligible(v_uid, e))
        order by e.starts_at limit 3) x), '[]'::jsonb),
    'past', coalesce((select jsonb_agg(x.j order by x.ended desc) from (
        select public.event_for_player(v_uid, e, v_ms) j, least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) ended
        from public.events e
        where e.kind = 'challenge' and public.event_status(e) = 'ended'
          and not exists (select 1 from public.festival_previews p where p.user_id = v_uid and p.festival_id = e.id)
          and exists (select 1 from public.event_contributions c where c.event_id = e.id and c.user_id = v_uid)
        order by 2 desc limit 10) x), '[]'::jsonb));
end $$;

-- Pays a finished challenge's reward once: XP, gold, and the item if not already owned.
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
  if not found or e.kind <> 'challenge' or e.published_at is null
     or (e.test_only and not exists (select 1 from auth.users u where u.id = v_uid and u.raw_user_meta_data ->> 'test' = 'true')) then
    raise exception 'Not your event' using errcode = 'P0001';
  end if;
  -- Serialises claims by one player on one event; the primary key is the final guard.
  perform pg_advisory_xact_lock(hashtext('event_reward:' || p_event || ':' || v_uid));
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

revoke execute on function public.event_eligible(uuid, public.events), public.events_on_for(uuid),
  public.event_count(uuid, text, text, text, text, text), public.event_for_player(uuid, public.events, boolean),
  public.event_on_answer(), public.event_on_win(), public.event_on_harvest(), public.event_on_lesson(), public.event_on_quest()
  from public, anon, authenticated;
revoke execute on function public.my_events(), public.claim_event_reward(text) from public, anon;
grant execute on function public.my_events(), public.claim_event_reward(text) to authenticated;
