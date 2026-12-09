-- Phase 9 (decision #98): admin_stats (from 20261209120100_class_challenge_teacher.sql) also reports events, the
-- daily level-ups and the frame-rate readings. Everything it returned before is unchanged.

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
  ),
  -- Phase 8: class challenges started in the shown days by a real teacher (decision #97).
  class_ch as (
    select e.id from public.events e join real_players r on r.id = e.created_by
    where e.kind = 'class' and (e.starts_at at time zone 'Asia/Kuala_Lumpur')::date >= v_from
  ),
  -- Phase 9 (decision #98): festivals, challenges and Lost Treasure on during the shown days (an event that began
  -- earlier and is still on counts). Test-only events are left out; class challenges have their own line.
  shown_events as (
    select e.id, e.kind, e.festival_kind, e.expedition, e.name_en, e.starts_at, e.ends_at, public.event_status(e) as status,
           (e.starts_at at time zone 'Asia/Kuala_Lumpur')::date as first_day,
           ((least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) - interval '1 second') at time zone 'Asia/Kuala_Lumpur')::date as last_day
    from public.events e
    where e.published_at is not null and not e.test_only and e.kind in ('festival', 'challenge', 'expedition')
      and (e.starts_at at time zone 'Asia/Kuala_Lumpur')::date <= v_today
      and least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) > (v_from::timestamp at time zone 'Asia/Kuala_Lumpur')
  ),
  -- A festival's own missions, in its dates (festival-long ones are keyed on its first day, daily ones on each day).
  festival_missions as (
    select s.id as event_id, m.user_id, m.progress, m.claimed_at
    from shown_events s
    join public.mission_templates t on t.festival_kind = s.festival_kind
    join public.player_missions m on m.template_id = t.id and m.period_start between s.first_day and s.last_day
    join real_players r on r.id = m.user_id
    where s.kind = 'festival'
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
    'class_challenges', jsonb_build_object(
        'started', (select count(*) from class_ch),
        'claimed', (select count(*) from public.event_rewards w join class_ch c on c.id = w.event_id)),
    'events', coalesce((select jsonb_agg(jsonb_build_object(
        'id', s.id, 'kind', s.kind, 'festival_kind', s.festival_kind, 'expedition', s.expedition, 'name_en', s.name_en,
        'starts_at', s.starts_at, 'ends_at', s.ends_at, 'status', s.status,
        'played', (select count(distinct p.user_id) from played p where p.day between s.first_day and least(s.last_day, v_today)),
        'took_part', case s.kind
          when 'expedition' then (select count(*) from public.expedition_players x join real_players r on r.id = x.user_id where x.event_id = s.id)
          when 'challenge' then (select count(distinct c.user_id) from public.event_contributions c join real_players r on r.id = c.user_id where c.event_id = s.id)
          else (select count(distinct fm.user_id) from festival_missions fm where fm.event_id = s.id and fm.progress > 0) end,
        'finished', case s.kind
          when 'festival' then (select count(distinct fm.user_id) from festival_missions fm where fm.event_id = s.id and fm.claimed_at is not null)
          else (select count(*) from public.event_rewards w join real_players r on r.id = w.user_id where w.event_id = s.id) end)
      order by s.starts_at desc, s.id) from shown_events s), '[]'::jsonb),
    -- Frame-rate readings from the world over the shown days, by platform, device and graphics setting.
    'frame_rates', coalesce((select jsonb_agg(jsonb_build_object(
        'platform', g.platform, 'device', g.device, 'quality', g.quality, 'readings', g.readings, 'bands', g.bands)
      order by g.platform, g.device, array_position(array['low', 'normal', 'high'], g.quality))
      from (select fr.platform, fr.device, fr.quality, sum(fr.n)::int as readings,
              jsonb_build_object(
                'under_20', coalesce(sum(fr.n) filter (where fr.band = 'under_20'), 0),
                '20_29', coalesce(sum(fr.n) filter (where fr.band = '20_29'), 0),
                '30_44', coalesce(sum(fr.n) filter (where fr.band = '30_44'), 0),
                '45_plus', coalesce(sum(fr.n) filter (where fr.band = '45_plus'), 0)) as bands
            from public.frame_rates fr where fr.day between v_from and v_today
            group by fr.platform, fr.device, fr.quality) g), '[]'::jsonb),
    'days', coalesce((select jsonb_agg(jsonb_build_object(
        'day', d.day,
        'new', (select count(*) from real_players r where r.joined = d.day),
        'active', (select count(distinct p.user_id) from played p where p.day = d.day),
        'questions', (select count(*) from answers a where a.day = d.day),
        'correct', (select count(*) from answers a where a.day = d.day and a.correct),
        'first_wins', (select count(*) from first_win f where f.day = d.day),
        'first_quests', (select count(*) from first_quest f where f.day = d.day),
        -- Topics that rose to each counted level that day (decision #98).
        'level_ups', (select jsonb_build_object(
            'improving', coalesce(sum(l.n) filter (where l.level = 'improving'), 0),
            'confident', coalesce(sum(l.n) filter (where l.level = 'confident'), 0),
            'mastered', coalesce(sum(l.n) filter (where l.level = 'mastered'), 0))
          from public.level_ups l where l.day = d.day),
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
