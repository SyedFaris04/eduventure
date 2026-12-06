-- Phase 2: the owner's player numbers add, per Malaysia day, how many real players set a focus topic (followed a
-- suggestion) and how many sent to their weakest topic answered it again 1 to 7 days later. admin_stats as in
-- 20261205110000_admin_stats.sql plus those two counts; real players are counted as before.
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
    'days', coalesce((select jsonb_agg(jsonb_build_object(
        'day', d.day,
        'new', (select count(*) from real_players r where r.joined = d.day),
        'active', (select count(distinct p.user_id) from played p where p.day = d.day),
        'questions', (select count(*) from answers a where a.day = d.day),
        'correct', (select count(*) from answers a where a.day = d.day and a.correct),
        'first_wins', (select count(*) from first_win f where f.day = d.day),
        'first_quests', (select count(*) from first_quest f where f.day = d.day),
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
