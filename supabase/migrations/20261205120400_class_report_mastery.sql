-- Phase 2 (P2): the class report adds each student's topic mastery rows. class_report as in
-- 20261118120000_teacher_mode.sql plus that key; own_class still limits it to the class's teacher.
create or replace function public.class_report(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_since timestamptz := date_trunc('week', now());
begin
  perform public.own_class(p_class);
  return jsonb_build_object(
    'quests', (select coalesce(jsonb_agg(jsonb_build_object('id', cq.id, 'subject', cq.subject_id, 'topic', cq.topic, 'tp', cq.tp,
                 'target', cq.target, 'due_on', cq.due_on,
                 'finished', (select count(*) from public.class_members m where m.class_id = p_class and public.quest_progress(m.student_id, cq.id) >= cq.target))
               order by cq.due_on), '[]'::jsonb)
               from public.class_quests cq where cq.class_id = p_class and cq.due_on >= current_date - 7),
    'students', (select coalesce(jsonb_agg(jsonb_build_object('student_id', m.student_id, 'name', ch.name,
                 'days', (select count(*) from public.learning_days d where d.user_id = m.student_id and d.day >= v_since::date),
                 'questions', (select count(*) from public.question_attempts a where a.user_id = m.student_id and a.created_at >= v_since),
                 'correct', (select count(*) from public.question_attempts a where a.user_id = m.student_id and a.created_at >= v_since and a.correct),
                 'quests', (select coalesce(jsonb_agg(jsonb_build_object('quest_id', cq.id, 'progress', public.quest_progress(m.student_id, cq.id))), '[]'::jsonb)
                            from public.class_quests cq where cq.class_id = p_class and cq.due_on >= current_date - 7),
                 -- Phase 2 (P2): the student's topic rows, for the teacher's mastery grid and CSV.
                 'mastery', (select coalesce(jsonb_agg(jsonb_build_object('subject_id', tm.subject_id, 'topic', tm.topic, 'attempts', tm.attempts,
                              'correct', tm.correct, 'mastery', tm.mastery, 'strength_days', tm.strength_days, 'due_at', tm.due_at,
                              'last_seen', tm.last_seen) order by tm.subject_id, tm.topic), '[]'::jsonb)
                            from public.topic_mastery tm where tm.user_id = m.student_id))
               order by ch.name nulls last), '[]'::jsonb)
               from public.class_members m left join public.characters ch on ch.user_id = m.student_id where m.class_id = p_class));
end $$;
