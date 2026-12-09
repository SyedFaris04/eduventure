-- Class challenges, review fixes (decision #97):
-- 1. start_class_challenge (from 20261209120100_class_challenge_teacher.sql): a target must be reachable. Each question
--    counts once, so an everyone's challenge can't ask for more than the questions there, nor a class goal for more
--    than those questions times the class's members.
-- 2. event_for_player (from 20261209120000_class_challenges.sql): the claim-from date shows only on a finished,
--    unclaimed card, rounded up to the next Malaysian day, and only if that is before the claim window closes;
--    otherwise capped_out says this week's class reward is had.

create or replace function public.start_class_challenge(p_class uuid, p_kind text, p_subject text, p_topic text, p_target int, p_days int)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_id text;
  v_count int;
  v_most int;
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
  -- Each question counts once: a target above the questions a student can be asked could never be reached (a class
  -- goal: those questions times the class's members). Counted as quest_catalog counts them.
  select count(*) into v_count from public.questions q
  where q.subject_id = p_subject and (p_topic is null or q.topic = p_topic)
    and (q.status = 'published' or (coalesce((select allow_draft_questions from public.app_settings), false) and q.status in ('in_review', 'approved')));
  v_most := case when p_kind = 'each' then v_count
                 else v_count * greatest(1, (select count(*) from public.class_members where class_id = p_class))::int end;
  if p_target > v_most then
    raise exception 'Only % questions there: a target can be % at most', v_count, v_most using errcode = '22023';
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
  ), state2 as (
    select s.*, (date_trunc('day', s.cap_until at time zone 'Asia/Kuala_Lumpur') + interval '1 day') at time zone 'Asia/Kuala_Lumpur' as cap_day
    from state s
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
    -- Only for a finished, unclaimed card, and only if the cap lifts (rounded up to the next Malaysian day) before the
    -- claim window closes; otherwise this week's class reward is had.
    'claim_after', case when s.complete and not s.claimed and s.cap_until > now()
                         and s.cap_day < least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) + interval '7 days' then s.cap_day end,
    'capped_out', s.complete and not s.claimed and s.cap_until > now()
                  and s.cap_day >= least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) + interval '7 days',
    'preview', s.preview)
  from state2 s
$$;
