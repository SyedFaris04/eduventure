-- Phase 2 (P1): the parent report adds the child's topic mastery rows and the topics open to them. child_report as in
-- 20261118110000_curriculum_tags.sql plus those two keys; own_child still limits it to the approved parent.
create or replace function public.child_report(p_child uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_today date;
  v_monday date;
  v_tz text;
  v_since timestamptz;
  v_days date[];
begin
  perform public.own_child(p_child);
  v_today := public.local_today(p_child);
  v_monday := date_trunc('week', v_today)::date;
  v_tz := coalesce((select timezone from public.user_settings where user_id = p_child), 'UTC');
  v_since := v_monday::timestamp at time zone v_tz;
  select coalesce(array_agg(day), '{}') into v_days from public.learning_days where user_id = p_child;
  return jsonb_build_object(
    'week', (select jsonb_agg(jsonb_build_object('day', v_monday + i,
               'minutes', coalesce((select minutes from public.play_minutes where user_id = p_child and day = v_monday + i), 0),
               'played', (v_monday + i) = any (v_days)) order by i) from generate_series(0, 6) i),
    'questions', (select count(*) from public.question_attempts where user_id = p_child and created_at >= v_since),
    'correct', (select count(*) from public.question_attempts where user_id = p_child and created_at >= v_since and correct),
    'lessons', (select count(*) from public.lesson_rewards where user_id = p_child and created_at >= v_since),
    'strong', (select coalesce(jsonb_agg(topic), '[]'::jsonb) from (select topic from public.topic_mastery
               where user_id = p_child and attempts >= 3 and mastery >= 0.75 order by mastery desc, attempts desc limit 3) s),
    'practise', (select coalesce(jsonb_agg(topic), '[]'::jsonb) from (select topic from public.topic_mastery
               where user_id = p_child and attempts >= 2 and mastery < 0.5 order by mastery, attempts desc limit 3) p),
    'streak', (public.streak_from_days(v_days, v_today) ->> 'current')::int,
    'topics', public.child_topics(p_child),
    -- Phase 2 (P1): the six mastery levels and the child's next step are worked out in the app from these rows.
    'mastery', (select coalesce(jsonb_agg(jsonb_build_object('subject_id', m.subject_id, 'topic', m.topic, 'attempts', m.attempts,
                 'correct', m.correct, 'mastery', m.mastery, 'strength_days', m.strength_days, 'due_at', m.due_at, 'last_seen', m.last_seen)
                 order by m.subject_id, m.topic), '[]'::jsonb)
               from public.topic_mastery m where m.user_id = p_child),
    'available', public.topics_for(p_child));
end $$;
