-- Phase 6: the owner's player numbers add team boss fights (decision #95): fights begun in the shown days whose leader is
-- a real player, how they ended, and the average right answers per fighter. admin_stats as in
-- 20261206100200_admin_stats_missions.sql plus that.
create or replace function public.admin_stats(p_days int default 14) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_start constant date := date '2026-12-05';
  v_today date := (now() at time zone 'Asia/Kuala_Lumpur')::date;
  v_from date := greatest(v_today - least(greatest(coalesce(p_days, 14), 1), 90) + 1, v_start);
  v_result jsonb;
begin
  if not public.has_role(array['admin']) then
    raise exception 'Admins only' using errcode = '42501';
  end if;

  with real_players as (
    select u.id, (u.created_at at time zone 'Asia/Kuala_Lumpur')::date as joined
    from auth.users u
    where coalesce(u.raw_user_meta_data ->> 'test', '') <> 'true'
      and u.created_at >= (v_start::timestamp at time zone 'Asia/Kuala_Lumpur')
  ),
  played as (
    select m.user_id, m.day from public.play_minutes m join real_players r on r.id = m.user_id
  ),
  answers as (
    select (a.created_at at time zone 'Asia/Kuala_Lumpur')::date as day, a.correct
    from public.question_attempts a join real_players r on r.id = a.user_id
  ),
  first_win as (
    select min((e.ended_at at time zone 'Asia/Kuala_Lumpur')::date) as day
    from public.encounters e join real_players r on r.id = e.user_id
    where e.status = 'won' group by e.user_id
  ),
  first_quest as (
    select min((s.completed_at at time zone 'Asia/Kuala_Lumpur')::date) as day
    from public.story_progress s join real_players r on r.id = s.user_id
    where s.completed_at is not null group by s.user_id
  ),
  -- Phase 2: focus topics set (following a suggestion, or Focus on this in the tree).
  focus as (
    select f.user_id, f.subject_id, f.topic, f.reason, f.set_at, (f.set_at at time zone 'Asia/Kuala_Lumpur')::date as day
    from public.learning_focus f join real_players r on r.id = f.user_id
  ),
  -- Phase 3: the regular daily missions handed out and finished (decision #92).
  missions as (
    select m.period_start as day, m.completed_at
    from public.player_missions m
    join public.mission_templates t on t.id = m.template_id and t.pool is not null and t.period = 'daily'
    join real_players r on r.id = m.user_id
  ),
  -- Kinds of activity per player over the last 7 days (as recent_activities counts them).
  kinds as (
    select a.user_id, count(distinct a.kind) as n from (
      select e.user_id, 'battle' as kind from public.encounters e where e.status = 'won' and e.ended_at > now() - interval '7 days'
      union all
      select h.user_id, 'harvest' from public.harvest_cooldowns h where h.ready_at > now() - interval '7 days'
      union all
      select l.user_id, 'lesson' from public.lesson_attempts l
      where greatest(l.created_at, coalesce(l.last_answer_at, l.created_at)) > now() - interval '7 days'
      union all
      select s.user_id, 'story' from public.story_progress s where s.completed_at > now() - interval '7 days'
    ) a join real_players r on r.id = a.user_id
    group by a.user_id
  ),
  -- Phase 6: team boss fights begun in the shown days whose leader is a real player (decision #95).
  coop as (
    select f.id, f.status from public.coop_fights f join real_players r on r.id = f.leader
    where f.started_at is not null and (f.started_at at time zone 'Asia/Kuala_Lumpur')::date >= v_from
  )
  select jsonb_build_object(
    'since', v_start,
    'totals', jsonb_build_object(
      'players', (select count(*) from real_players),
      'questions', (select count(*) from answers)),
    -- Of the players who joined long enough ago, how many played again the next day, and 7 days after joining.
    'return', jsonb_build_object(
      'day1', (select jsonb_build_object('players', count(*), 'returned',
                 count(*) filter (where exists (select 1 from played p where p.user_id = r.id and p.day = r.joined + 1)))
               from real_players r where r.joined <= v_today - 1),
      'day7', (select jsonb_build_object('players', count(*), 'returned',
                 count(*) filter (where exists (select 1 from played p where p.user_id = r.id and p.day = r.joined + 7)))
               from real_players r where r.joined <= v_today - 7)),
    'variety', (select jsonb_build_object('players', count(*), 'average', round(avg(k.n), 1)) from kinds k),
    'coop', (select jsonb_build_object(
        'started', count(*), 'won', count(*) filter (where c.status = 'won'), 'lost', count(*) filter (where c.status = 'lost'),
        'abandoned', count(*) filter (where c.status = 'abandoned'),
        'right_per_fighter', (select round(avg(b.right_count), 1) from public.boss_runs b join coop c2 on c2.id = b.coop_fight))
      from coop c),
    'days', coalesce((select jsonb_agg(jsonb_build_object(
        'day', d.day,
        'new', (select count(*) from real_players r where r.joined = d.day),
        'active', (select count(distinct p.user_id) from played p where p.day = d.day),
        'questions', (select count(*) from answers a where a.day = d.day),
        'correct', (select count(*) from answers a where a.day = d.day and a.correct),
        'first_wins', (select count(*) from first_win f where f.day = d.day),
        'first_quests', (select count(*) from first_quest f where f.day = d.day),
        'missions_given', (select count(*) from missions m where m.day = d.day),
        'missions_done', (select count(*) from missions m where m.day = d.day and m.completed_at is not null),
        'followed', (select count(distinct f.user_id) from focus f where f.day = d.day),
        -- Sent to their weakest topic that day, and answered it again 1 to 7 days later.
        'returned_weak', (select count(distinct f.user_id) from focus f where f.day = d.day and f.reason = 'weakest'
          and exists (select 1 from public.question_attempts a join public.questions q on q.id = a.question_id
                      where a.user_id = f.user_id and q.subject_id = f.subject_id and q.topic = f.topic
                        and a.created_at >= f.set_at + interval '1 day' and a.created_at <= f.set_at + interval '7 days'))) order by d.day desc)
      from (select generate_series(v_from, v_today, interval '1 day')::date as day) d), '[]'::jsonb)
  ) into v_result;
  return v_result;
end $$;
