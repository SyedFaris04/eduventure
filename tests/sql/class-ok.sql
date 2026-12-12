-- Run: npx supabase db query --remote --yes -f tests/sql/class-ok.sql → the run ends with the error
-- "class-ok: ok=true fails={}". The block always raises at the end, so every row it writes is rolled back.
-- Class challenges (decision #97): events with kind 'class' for one class's members only; an everyone's challenge
-- counts each student's own right answers, a class goal (shared) the class's together, paying students with at least 3
-- towards it; nothing before the start or after an early end counts; one class reward a week per student; a student
-- who left the class can't claim; class challenges stay out of /admin's events. The four newest test accounts play:
-- u1 the teacher, u2 and u3 students, u4 not in the class.
do $$
declare
  u1 uuid;
  u2 uuid;
  u3 uuid;
  u4 uuid;
  v_admin uuid;
  v_class uuid;
  v_fails text[] := '{}';
  v_msg text;
  v_j jsonb;
  v_q text[];
  v_xp bigint;
  n int;
  v_subject text;
  v_topic text;
  v_count int;
begin
  select x.id into u1 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1;
  select x.id into u2 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1 offset 1;
  select x.id into u3 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1 offset 2;
  select x.id into u4 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1 offset 3;
  select r.user_id into v_admin from public.admin_roles r where r.role = 'admin' limit 1;
  update public.profiles set birth_year = 2000, is_guest = false where id in (u1, u2, u3, u4);
  delete from public.question_attempts where user_id in (u2, u3);
  delete from public.event_rewards where user_id in (u2, u3);
  select array_agg(id order by id) into v_q from (select id from public.questions where subject_id = 'science' order by id limit 15) s;

  if to_regclass('public.events') is null or not exists (select 1 from information_schema.columns where table_name = 'events' and column_name = 'class_id') then
    raise exception 'class-ok: ok=false fails=% (rolled back)', v_fails || 'events.class_id missing'::text;
  end if;

  insert into public.classes (teacher_id, name, code) values (u1, 'Kelas Ujian', 'ZZ' || substr(md5(random()::text), 1, 6)) returning id into v_class;
  insert into public.class_members (class_id, student_id) values (v_class, u2), (v_class, u3);
  -- Before any challenge exists: these never count.
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded) values (u3, v_q[14], true, 0, 0), (u3, v_q[15], true, 0, 0);

  insert into public.events (id, kind, class_id, name_en, name_ms, description_en, description_ms, starts_at, ends_at, published_at, reward_xp, reward_gold)
  values ('class_test_each', 'class', v_class, 'Class challenge', 'Cabaran kelas', 'A challenge from your teacher.', 'Cabaran daripada guru kamu.',
          now() - interval '1 hour', now() + interval '7 days', now() - interval '1 hour', 100, 50),
         ('class_test_together', 'class', v_class, 'Class challenge', 'Cabaran kelas', 'A challenge from your teacher.', 'Cabaran daripada guru kamu.',
          now() - interval '1 hour', now() + interval '7 days', now() - interval '1 hour', 100, 50);
  insert into public.event_objectives (event_id, idx, kind, subject_id, target, shared) values
    ('class_test_each', 1, 'answer_subject', 'science', 5, false), ('class_test_together', 1, 'answer_subject', 'science', 6, true);

  -- Only members take part; an archived class makes no one eligible.
  if not public.event_eligible(u2, (select e from public.events e where id = 'class_test_each')) then v_fails := v_fails || 'a member is not eligible'::text; end if;
  if public.event_eligible(u4, (select e from public.events e where id = 'class_test_each')) then v_fails := v_fails || 'a non-member is eligible'::text; end if;
  update public.classes set archived_at = now() where id = v_class;
  if public.event_eligible(u2, (select e from public.events e where id = 'class_test_each')) then v_fails := v_fails || 'an archived class still counts'::text; end if;
  update public.classes set archived_at = null where id = v_class;

  -- The counting wakes for a class challenge only in its own class, not for every player while any class has one.
  if not public.events_on_for(u2) then v_fails := v_fails || 'a member''s answers don''t wake the counting'::text; end if;
  if public.events_on_for(u4) <> (exists (select 1 from public.events e where e.kind = 'challenge' and public.event_status(e) = 'live')
                                  or exists (select 1 from public.festival_previews p join public.events e on e.id = p.festival_id
                                             where p.user_id = u4 and e.kind = 'challenge')) then
    v_fails := v_fails || 'another class''s challenge wakes the counting for a non-member'::text;
  end if;

  -- Counting: different right answers in the subject, each once; a repeat and a wrong one don't count.
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded)
    select u2, v_q[k], true, 0, 0 from generate_series(1, 5) k;
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded) values
    (u2, v_q[1], true, 0, 0), (u2, v_q[6], false, 0, 0), (u3, v_q[7], true, 0, 0);
  v_j := public.event_for_player(u2, (select e from public.events e where id = 'class_test_each'), false);
  if v_j ->> 'kind' <> 'class' or v_j ->> 'class_name' <> 'Kelas Ujian' then v_fails := v_fails || ('class fields: ' || v_j::text); end if;
  if (v_j -> 'objectives' -> 0 ->> 'progress')::int <> 5 or not (v_j ->> 'complete')::boolean then v_fails := v_fails || ('each, u2: ' || v_j::text); end if;
  if (select count(*) from public.event_contributions where event_id = 'class_test_each' and user_id = u3) <> 1 then
    v_fails := v_fails || 'answers from before the challenge counted'::text;
  end if;
  v_j := public.event_for_player(u2, (select e from public.events e where id = 'class_test_together'), false);
  if (v_j -> 'objectives' -> 0 ->> 'progress')::int <> 6 or (v_j -> 'objectives' -> 0 ->> 'mine')::int <> 5
     or (v_j -> 'objectives' -> 0 ->> 'helpers')::int <> 2 or not (v_j -> 'objectives' -> 0 ->> 'shared')::boolean or not (v_j ->> 'complete')::boolean then
    v_fails := v_fails || ('together, u2: ' || v_j::text);
  end if;
  v_j := public.event_for_player(u3, (select e from public.events e where id = 'class_test_together'), false);
  if (v_j ->> 'complete')::boolean then v_fails := v_fails || 'a student with 1 right answer shares the class goal'::text; end if;

  -- Ended early: nothing counts after it, and the finished can still claim.
  update public.events set ended_early_at = now() where id = 'class_test_together';
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded) values (u3, v_q[8], true, 0, 0);
  if (select count(*) from public.event_contributions where event_id = 'class_test_together' and user_id = u3) <> 1 then
    v_fails := v_fails || 'an answer counted after the early end'::text;
  end if;
  select xp into v_xp from public.player_xp where user_id = u2;
  perform set_config('request.jwt.claims', json_build_object('sub', u2, 'role', 'authenticated')::text, true);
  begin
    perform public.claim_event_reward('class_test_together');
  exception when others then
    get stacked diagnostics v_msg = message_text;
    v_fails := v_fails || ('claiming after the early end: ' || v_msg);
  end;
  if (select xp from public.player_xp where user_id = u2) <> v_xp + 100 then v_fails := v_fails || 'the class reward is not 100 XP'::text; end if;

  -- One class reward a week: the second is refused, and the card says when.
  begin
    perform public.claim_event_reward('class_test_each');
    v_fails := v_fails || 'a second class reward in a week was paid'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'One class challenge reward a week' then v_fails := v_fails || ('second class reward: ' || v_msg); end if;
  end;
  v_j := public.event_for_player(u2, (select e from public.events e where id = 'class_test_each'), false);
  if v_j ->> 'claim_after' is null or (v_j ->> 'can_claim')::boolean then v_fails := v_fails || ('weekly cap on the card: ' || v_j::text); end if;
  perform set_config('request.jwt.claims', '', true);

  -- A student who left the class: counting stops, and a finished challenge can't be claimed.
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded)
    select u3, v_q[k], true, 0, 0 from generate_series(9, 12) k;
  delete from public.class_members where class_id = v_class and student_id = u3;
  select count(*) into n from public.event_contributions where event_id = 'class_test_each' and user_id = u3;
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded) values (u3, v_q[13], true, 0, 0);
  if (select count(*) from public.event_contributions where event_id = 'class_test_each' and user_id = u3) <> n then v_fails := v_fails || 'a student who left still counts'::text; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', u3, 'role', 'authenticated')::text, true);
  begin
    perform public.claim_event_reward('class_test_each');
    v_fails := v_fails || 'a student who left claimed'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'Not your event' then v_fails := v_fails || ('a student who left: ' || v_msg); end if;
  end;
  v_j := public.my_events('en');
  if exists (select 1 from jsonb_array_elements(v_j -> 'live') x where x ->> 'id' = 'class_test_each') then v_fails := v_fails || 'a student who left still sees the live challenge'::text; end if;
  -- ...and a finished card says why it can't be claimed; a member's card doesn't.
  v_j := public.event_for_player(u3, (select e from public.events e where id = 'class_test_each'), false);
  if (v_j ->> 'complete')::boolean is not true or (v_j ->> 'left_class')::boolean is not true then
    v_fails := v_fails || ('a student who left gets no reason: ' || v_j::text);
  end if;
  if (public.event_for_player(u2, (select e from public.events e where id = 'class_test_each'), false) ->> 'left_class')::boolean then
    v_fails := v_fails || 'a member is told they left'::text;
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', u2, 'role', 'authenticated')::text, true);
  v_j := public.my_events('en');
  if not exists (select 1 from jsonb_array_elements(v_j -> 'live') x where x ->> 'id' = 'class_test_each' and x ->> 'kind' = 'class') then
    v_fails := v_fails || 'a member doesn''t see the live challenge'::text;
  end if;

  -- The claim-from date shows only on a finished, unclaimed card, and only if the cap lifts before the claim window
  -- closes; otherwise the card says this week's class reward is had (u2 claimed one above).
  insert into public.events (id, kind, class_id, name_en, name_ms, description_en, description_ms, starts_at, ends_at, published_at, reward_xp, reward_gold)
  values ('class_test_open', 'class', v_class, 'Class challenge', 'Cabaran kelas', 'A challenge from your teacher.', 'Cabaran daripada guru kamu.',
          now() - interval '1 hour', now() + interval '3 days', now() - interval '1 hour', 100, 50),
         ('class_test_late', 'class', v_class, 'Class challenge', 'Cabaran kelas', 'A challenge from your teacher.', 'Cabaran daripada guru kamu.',
          now() - interval '3 days', now() - interval '2 days', now() - interval '3 days', 100, 50);
  insert into public.event_objectives (event_id, idx, kind, subject_id, target, shared) values
    ('class_test_open', 1, 'answer_subject', 'science', 50, false), ('class_test_late', 1, 'answer_subject', 'science', 1, false);
  insert into public.event_contributions (event_id, user_id, idx, source) values ('class_test_late', u2, 1, 'q:late');
  v_j := public.event_for_player(u2, (select e from public.events e where id = 'class_test_open'), false);
  if v_j ? 'claim_after' and v_j ->> 'claim_after' is not null then v_fails := v_fails || 'an unfinished card says when to claim'::text; end if;
  v_j := public.event_for_player(u2, (select e from public.events e where id = 'class_test_late'), false);
  if v_j ->> 'claim_after' is not null or not coalesce((v_j ->> 'capped_out')::boolean, false) then
    v_fails := v_fails || ('a window closing before the cap lifts: ' || v_j::text);
  end if;

  -- A challenge must be winnable: a target above the questions there is refused (a class goal: questions × members).
  select subject_id, topic, count(*)::int into v_subject, v_topic, v_count from public.questions
  where status = 'published' or (coalesce((select allow_draft_questions from public.app_settings), false) and status in ('in_review', 'approved'))
  group by subject_id, topic having count(*) < 5 order by count(*), subject_id, topic limit 1;
  update public.events set ended_early_at = now() where class_id = v_class and ended_early_at is null;
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  begin
    perform public.start_class_challenge(v_class, 'each', v_subject, v_topic, 5, 7);
    v_fails := v_fails || format('a %s-question topic took a target of 5', v_count);
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg not like 'Only % questions there%' then v_fails := v_fails || ('a too-small topic: ' || v_msg); end if;
  end;
  begin
    perform public.start_class_challenge(v_class, 'together', v_subject, v_topic, 10, 7);
    v_fails := v_fails || format('a class goal of 10 took a %s-question topic with one student', v_count);
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg not like 'Only % questions there%' then v_fails := v_fails || ('a too-small class goal: ' || v_msg); end if;
  end;
  perform set_config('request.jwt.claims', '', true);

  -- Class challenges stay out of /admin's events, and /admin can't overwrite one.
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  if exists (select 1 from jsonb_array_elements(public.admin_events()) x where x ->> 'id' like 'class_test_%') then v_fails := v_fails || 'a class challenge is listed in /admin'::text; end if;
  begin
    perform public.admin_save_event(jsonb_build_object('id', 'class_test_each', 'kind', 'challenge'));
    v_fails := v_fails || '/admin saved over a class challenge'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'That is a class challenge' then v_fails := v_fails || ('/admin saving a class id: ' || v_msg); end if;
  end;
  perform set_config('request.jwt.claims', '', true);

  -- Deleting a teacher's account (their class and its challenges go with it) still works once a student has claimed a
  -- reward; the student keeps the XP and gold already paid.
  if not exists (select 1 from public.event_rewards r join public.events e on e.id = r.event_id where e.class_id = v_class) then
    v_fails := v_fails || 'no claimed class reward to test the teacher''s deletion with'::text;
  end if;
  select xp into v_xp from public.player_xp where user_id = u2;
  begin
    delete from auth.users where id = u1;
    if exists (select 1 from public.events where class_id = v_class) then v_fails := v_fails || 'the class challenges outlived the teacher'::text; end if;
    if (select xp from public.player_xp where user_id = u2) is distinct from v_xp then v_fails := v_fails || 'deleting the teacher changed a student''s XP'::text; end if;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    v_fails := v_fails || ('deleting a teacher after a claim: ' || v_msg);
  end;

  raise exception 'class-ok: ok=% fails=% (rolled back)', cardinality(v_fails) = 0, v_fails;
end $$;
