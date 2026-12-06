-- Phase 3 (decision #92): each player's own missions. Every day and every week the server chooses three regular
-- missions per player, one per slot: a learning one, one from what they did in the last 7 days, and one they didn't do.
-- Only doable missions are offered. The Returning revision mission and festival missions are added as before.
-- Pay stays where it was: a day 75–80 XP, a week about 300.

alter table public.mission_templates add column pool text check (pool in ('learning', 'activity'));
alter table public.mission_templates drop constraint mission_templates_kind_check;
alter table public.mission_templates add constraint mission_templates_kind_check
  check (kind in ('answer_correct', 'answer_subject', 'defeat_monsters', 'defeat_returning', 'harvest', 'lesson', 'story_quest',
                  'defeat_island', 'visit_friend'));

update public.mission_templates set pool = 'learning', xp_reward = 30, gold_reward = 15 where id = 'd_correct_10';
update public.mission_templates set pool = 'learning', xp_reward = 25, gold_reward = 12 where id = 'd_subject_5';
update public.mission_templates set pool = 'activity', xp_reward = 25, gold_reward = 12 where id = 'd_defeat_3';
update public.mission_templates set pool = 'learning', xp_reward = 120, gold_reward = 60 where id = 'w_correct_50';
update public.mission_templates set pool = 'activity', xp_reward = 100, gold_reward = 50 where id = 'w_defeat_12';
update public.mission_templates set pool = 'activity', xp_reward = 80, gold_reward = 40 where id = 'w_story_3';
insert into public.mission_templates (id, period, kind, target, xp_reward, gold_reward, pool) values
  ('d_island_2', 'daily', 'defeat_island', 2, 25, 12, 'activity'),
  ('d_harvest_5', 'daily', 'harvest', 5, 25, 12, 'activity'),
  ('d_lesson_1', 'daily', 'lesson', 1, 25, 12, 'activity'),
  ('d_visit_1', 'daily', 'visit_friend', 1, 25, 12, 'activity'),
  ('w_subject_25', 'weekly', 'answer_subject', 25, 120, 60, 'learning'),
  ('w_island_8', 'weekly', 'defeat_island', 8, 100, 50, 'activity'),
  ('w_harvest_25', 'weekly', 'harvest', 25, 90, 45, 'activity'),
  ('w_lesson_5', 'weekly', 'lesson', 5, 100, 50, 'activity');

alter table public.player_missions
  add column slot text check (slot in ('learning', 'recent', 'new')),
  add column island_id text references public.islands (id),
  add column swapped_from text,
  add column swapped_at timestamptz;

-- What the player did in the last 7 days: 'battle', 'island:<id>' per island battled on, 'harvest', 'lesson', 'story'.
-- Visits aren't recorded, so a visit is never "recent".
create or replace function public.recent_activities(p_user uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(distinct a), '{}') from (
    select 'battle'::text as a from public.encounters e
    where e.user_id = p_user and e.status = 'won' and e.ended_at > now() - interval '7 days'
    union all
    select 'island:' || m.island_id from public.encounters e join public.monsters m on m.id = e.monster_id
    where e.user_id = p_user and e.status = 'won' and e.ended_at > now() - interval '7 days'
    union all
    select 'harvest' from public.harvest_cooldowns h where h.user_id = p_user and h.ready_at > now() - interval '7 days'
    union all
    select 'lesson' from public.lesson_attempts l
    where l.user_id = p_user and greatest(l.created_at, coalesce(l.last_answer_at, l.created_at)) > now() - interval '7 days'
    union all
    select 'story' from public.story_progress s where s.user_id = p_user and s.completed_at > now() - interval '7 days'
  ) x
$$;

-- Whether the player can do this mission now (decision #92). Never an impossible mission.
create or replace function public.mission_doable(p_user uuid, p_template text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  t public.mission_templates;
begin
  select * into t from public.mission_templates where id = p_template;
  if not found then return false; end if;
  return case t.kind
    -- A subject mission needs a subject with questions open to the player.
    when 'answer_subject' then jsonb_array_length(public.topics_for(p_user)) > 0
    when 'story_quest' then exists (select 1 from public.story_quests q where not exists (
      select 1 from public.story_progress p where p.user_id = p_user and p.quest_id = q.id and p.completed_at is not null))
    -- A visit needs the player allowed to visit, and a friend whose island is open to them.
    when 'visit_friend' then public.visit_refusal(p_user) is null and exists (
      select 1 from public.friendships f
      join public.island_visit_settings v on v.user_id = case when f.user_a = p_user then f.user_b else f.user_a end
      where p_user in (f.user_a, f.user_b) and v.open and public.visibility_reason(v.user_id) is null
        and not exists (select 1 from public.player_blocks b join public.profiles p on p.public_id = b.blocked_public_id
                        where (b.user_id = v.user_id and p.id = p_user) or (b.user_id = p_user and p.id = v.user_id)))
    when 'defeat_returning' then exists (select 1 from public.due_topics(p_user))
    -- Battles anywhere (every island can be reached by boat), harvesting (no tool except for crystal), lessons (replays
    -- count) and right answers are always doable.
    else true
  end;
end $$;

-- The period's three regular missions for this player, one per slot: learning, recent and new.
create or replace function public.pick_missions(p_user uuid, p_period text)
returns table (template_id text, slot text, subject_id text, island_id text, target int)
language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_recent text[] := public.recent_activities(p_user);
  v_subject text;
  v_islands text[];
  v_island_recent text;
  v_island_new text;
  v_left int;
  v_learning text;
  v_recent_t text;
  v_new_t text;
begin
  select x ->> 'subject' into v_subject from jsonb_array_elements(public.topics_for(p_user)) x order by random() limit 1;
  select array_agg(distinct m.island_id) into v_islands from public.monsters m join public.islands i on i.id = m.island_id;
  select i into v_island_recent from unnest(v_islands) i where ('island:' || i) = any (v_recent) order by random() limit 1;
  select i into v_island_new from unnest(v_islands) i where not (('island:' || i) = any (v_recent)) order by random() limit 1;
  select count(*) into v_left from public.story_quests q where not exists (
    select 1 from public.story_progress p where p.user_id = p_user and p.quest_id = q.id and p.completed_at is not null);

  -- Learning: right answers, or right answers in one of the player's subjects (when one has questions).
  select t.id into v_learning from public.mission_templates t
  where t.period = p_period and t.pool = 'learning' and (t.kind <> 'answer_subject' or v_subject is not null)
  order by random() limit 1;

  -- Recent: an activity done in the last 7 days. With no recent play, the battle mission.
  select t.id into v_recent_t from public.mission_templates t
  where t.period = p_period and t.pool = 'activity' and public.mission_doable(p_user, t.id)
    and case t.kind
          when 'defeat_monsters' then 'battle' = any (v_recent)
          when 'defeat_island' then v_island_recent is not null
          when 'harvest' then 'harvest' = any (v_recent)
          when 'lesson' then 'lesson' = any (v_recent)
          when 'story_quest' then 'story' = any (v_recent)
          else false
        end
  order by random() limit 1;
  v_recent_t := coalesce(v_recent_t, case p_period when 'daily' then 'd_defeat_3' else 'w_defeat_12' end);

  -- New: an activity not done in the last 7 days; if every one was, any other doable activity.
  select t.id into v_new_t from public.mission_templates t
  where t.period = p_period and t.pool = 'activity' and t.id <> v_recent_t and public.mission_doable(p_user, t.id)
    and case t.kind
          when 'defeat_monsters' then not ('battle' = any (v_recent))
          when 'defeat_island' then v_island_new is not null
          when 'harvest' then not ('harvest' = any (v_recent))
          when 'lesson' then not ('lesson' = any (v_recent))
          when 'story_quest' then not ('story' = any (v_recent))
          else true
        end
  order by random() limit 1;
  if v_new_t is null then
    select t.id into v_new_t from public.mission_templates t
    where t.period = p_period and t.pool = 'activity' and t.id <> v_recent_t and public.mission_doable(p_user, t.id)
    order by random() limit 1;
  end if;

  return query
  select t.id, s.slot,
         case when t.kind = 'answer_subject' then v_subject end,
         case when t.kind = 'defeat_island' then
           case s.slot when 'recent' then v_island_recent else coalesce(v_island_new, v_islands[1 + floor(random() * cardinality(v_islands))::int]) end
         end,
         case when t.kind = 'story_quest' then least(t.target, v_left) else t.target end
  from (values (v_learning, 'learning', 1), (v_recent_t, 'recent', 2), (v_new_t, 'new', 3)) s (id, slot, ord)
  join public.mission_templates t on t.id = s.id
  order by s.ord;
end $$;

-- ensure_missions as in 20261120100001_festival_missions.sql, with the regular missions chosen once per period by
-- pick_missions (only when the period has none yet, so release day keeps the old set), one call at a time per player.
create or replace function public.ensure_missions(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_today date := public.local_today(p_user);
  v_week date := date_trunc('week', v_today)::date;
  v_due int;
begin
  perform pg_advisory_xact_lock(hashtext('missions:' || p_user::text));
  if not exists (select 1 from public.player_missions m join public.mission_templates t on t.id = m.template_id
                 where m.user_id = p_user and t.pool is not null and t.period = 'daily' and m.period_start = v_today) then
    insert into public.player_missions (user_id, template_id, period_start, subject_id, island_id, target, slot)
    select p_user, p.template_id, v_today, p.subject_id, p.island_id, p.target, p.slot from public.pick_missions(p_user, 'daily') p
    on conflict (user_id, template_id, period_start) do nothing;
  end if;
  if not exists (select 1 from public.player_missions m join public.mission_templates t on t.id = m.template_id
                 where m.user_id = p_user and t.pool is not null and t.period = 'weekly' and m.period_start = v_week) then
    insert into public.player_missions (user_id, template_id, period_start, subject_id, island_id, target, slot)
    select p_user, p.template_id, v_week, p.subject_id, p.island_id, p.target, p.slot from public.pick_missions(p_user, 'weekly') p
    on conflict (user_id, template_id, period_start) do nothing;
  end if;
  -- The Returning revision mission, while something is due (decision #29).
  select count(*) into v_due from public.due_topics(p_user);
  insert into public.player_missions (user_id, template_id, period_start, target)
  select p_user, t.id, v_today, least(t.target, v_due) from public.mission_templates t
  where t.kind = 'defeat_returning' and t.festival_kind is null and v_due > 0
  on conflict (user_id, template_id, period_start) do nothing;
  -- Festival missions, only while their festival is on: daily ones per local day, the rest once per festival.
  insert into public.player_missions (user_id, template_id, period_start, target)
  select p_user, t.id, case t.period when 'daily' then v_today else a.starts_on end, t.target
  from public.mission_templates t join public.active_festivals(p_user) a on a.kind = t.festival_kind
  on conflict (user_id, template_id, period_start) do nothing;
end $$;

-- my_missions as in 20261120100001_festival_missions.sql, plus each mission's slot, island, whether it was swapped,
-- and whether it can be swapped now (a daily regular mission, unfinished, no swap yet today, and something to swap to).
create or replace function public.my_missions() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_swapped boolean;
  v_learning int;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  perform public.ensure_missions(v_uid);
  select exists (select 1 from public.player_missions where user_id = v_uid and period_start = public.local_today(v_uid) and swapped_at is not null)
  into v_swapped;
  select count(*) into v_learning from public.mission_templates where period = 'daily' and pool = 'learning' and public.mission_doable(v_uid, id);
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', m.id, 'template_id', m.template_id, 'period', t.period, 'subject', m.subject_id,
      'progress', m.progress, 'target', m.target, 'completed', m.completed_at is not null, 'claimed', m.claimed_at is not null,
      'xp', t.xp_reward, 'gold', t.gold_reward, 'festival', t.festival_kind, 'tokens', t.token_reward,
      'ends_on', case when t.period = 'festival' then a.ends_on end,
      'slot', m.slot, 'island', m.island_id, 'swapped', m.swapped_at is not null,
      'can_swap', t.period = 'daily' and m.slot is not null and m.completed_at is null and m.claimed_at is null and not v_swapped
                  and (m.slot <> 'learning' or v_learning > 1)) order by t.period, t.id), '[]'::jsonb)
    from public.current_missions(v_uid) m
    join public.mission_templates t on t.id = m.template_id
    left join public.active_festivals(v_uid) a on a.kind = t.festival_kind);
end $$;

revoke execute on function public.recent_activities(uuid), public.mission_doable(uuid, text), public.pick_missions(uuid, text)
  from public, anon, authenticated;
