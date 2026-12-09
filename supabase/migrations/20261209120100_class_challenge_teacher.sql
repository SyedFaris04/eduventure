-- Class challenges, the teacher's side (decision #97): start one for your own class (everyone's challenge or a class
-- goal; a subject or one of its topics; 3, 7 or 14 days from now; one live per class), end it early, and read its
-- progress for your own class's members. A class goal's target may be up to 2000 (other event goals stay at 200).
-- admin_stats (from 20261208100300_coop_stats.sql) gains the class challenges started and their rewards claimed.

alter table public.event_objectives drop constraint event_objectives_target_check;
alter table public.event_objectives add constraint event_objectives_target_check
  check (target between 1 and 200 or (shared and target between 1 and 2000));

/** A class challenge as its teacher sees it: the goal, the class total and each current member's own count. */
create or replace function public.class_challenge_json(p_event text) returns jsonb
language sql stable security definer set search_path = '' as $$
  with ch as (
    select e, o.shared, o.subject_id, o.topic, o.target,
           (select count(*) from public.event_contributions c where c.event_id = e.id and c.idx = 1)::int as total
    from public.events e join public.event_objectives o on o.event_id = e.id and o.idx = 1
    where e.id = p_event and e.kind = 'class')
  select jsonb_build_object(
    'id', (ch.e).id, 'kind', case when ch.shared then 'together' else 'each' end,
    'subject', ch.subject_id, 'topic', ch.topic, 'target', ch.target,
    'starts_at', (ch.e).starts_at, 'ends_at', least((ch.e).ends_at, coalesce((ch.e).ended_early_at, (ch.e).ends_at)),
    'status', public.event_status(ch.e), 'total', ch.total,
    'students', coalesce((select jsonb_agg(jsonb_build_object('student_id', m.student_id, 'name', chr.name, 'progress', p.n,
        'done', case when ch.shared then p.n >= 3 and ch.total >= ch.target else p.n >= ch.target end)
        order by chr.name nulls last, m.student_id)
      from public.class_members m
      left join public.characters chr on chr.user_id = m.student_id
      cross join lateral (select count(*)::int as n from public.event_contributions c
                          where c.event_id = (ch.e).id and c.idx = 1 and c.user_id = m.student_id) p
      where m.class_id = (ch.e).class_id), '[]'::jsonb))
  from ch
$$;

create or replace function public.start_class_challenge(p_class uuid, p_kind text, p_subject text, p_topic text, p_target int, p_days int)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_id text;
begin
  perform public.own_class(p_class);
  if p_kind is null or p_kind not in ('each', 'together') then raise exception 'Unknown kind' using errcode = '22023'; end if;
  if p_days is null or p_days not in (3, 7, 14) then raise exception 'Choose 3, 7 or 14 days' using errcode = '22023'; end if;
  if p_target is null or (p_kind = 'each' and p_target not between 5 and 50) or (p_kind = 'together' and p_target not between 10 and 2000) then
    raise exception 'Target out of range' using errcode = '22023';
  end if;
  if not exists (select 1 from public.subjects where id = p_subject)
     or (p_topic is not null and not exists (select 1 from public.questions where subject_id = p_subject and topic = p_topic)) then
    raise exception 'Unknown subject or topic' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('class_challenge:' || p_class));
  if exists (select 1 from public.events e where e.class_id = p_class and public.event_status(e) = 'live') then
    raise exception 'This class already has a challenge on' using errcode = 'P0001';
  end if;
  v_id := 'class_' || substr(md5(gen_random_uuid()::text), 1, 20);
  insert into public.events (id, kind, class_id, name_en, name_ms, description_en, description_ms, starts_at, ends_at, published_at,
                             reward_xp, reward_gold, created_by)
  values (v_id, 'class', p_class, 'Class challenge', 'Cabaran kelas', 'A challenge from your teacher.', 'Cabaran daripada guru kamu.',
          now(), now() + make_interval(days => p_days), now(), 100, 50, v_uid);
  insert into public.event_objectives (event_id, idx, kind, subject_id, topic, target, shared)
  values (v_id, 1, case when p_topic is null then 'answer_subject' else 'answer_topic' end, p_subject, p_topic, p_target, p_kind = 'together');
  insert into public.audit_logs (actor_id, action, target, data)
    values (v_uid, 'class.challenge_started', v_id, jsonb_build_object('class', p_class, 'kind', p_kind, 'target', p_target, 'days', p_days));
  return public.class_challenge_json(v_id);
end $$;

create or replace function public.end_class_challenge(p_event text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not exists (select 1 from public.events e join public.classes c on c.id = e.class_id
                                  where e.id = p_event and e.kind = 'class' and c.teacher_id = v_uid) then
    raise exception 'Not your challenge' using errcode = '42501';
  end if;
  update public.events set ended_early_at = now() where id = p_event and ended_early_at is null and now() < ends_at;
  insert into public.audit_logs (actor_id, action, target, data) values (v_uid, 'class.challenge_ended', p_event, '{}'::jsonb);
end $$;

/** The class's live challenge, else its most recent one, else null. */
create or replace function public.class_challenge(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.own_class(p_class);
  return public.class_challenge_json((select e.id from public.events e where e.class_id = p_class and e.kind = 'class'
                                      order by (public.event_status(e) = 'live') desc, e.starts_at desc limit 1));
end $$;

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

revoke execute on function public.class_challenge_json(text) from public, anon, authenticated;
revoke execute on function public.start_class_challenge(uuid, text, text, text, int, int), public.end_class_challenge(text),
  public.class_challenge(uuid) from public, anon;
grant execute on function public.start_class_challenge(uuid, text, text, text, int, int), public.end_class_challenge(text),
  public.class_challenge(uuid) to authenticated;
