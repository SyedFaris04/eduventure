-- Run: npx supabase db query --remote --yes -f tests/sql/events-ok.sql → the run ends with the error
-- "events-ok: ok=true fails=[]". The block always raises at the end, so every row it writes is rolled back.
-- The event system (decision #93): festivals moved into events keep their days, the live one stays on, the old table
-- is a read-only view, an event's status comes from the server's clock, and moving a festival's start moves its
-- festival-long missions. Each goal kind counts only its own activity, names come in the player's language, a
-- played event stays visible, and a draft can't be claimed.
do $$
declare
  u uuid;
  v_fails text[] := '{}';
  v_days text;
  v_status text;
  v_id uuid;
  v_admin uuid;
  v_q1 text;
  v_q2 text;
  v_lesson text;
  v_att uuid;
  v_msg text;
  v_qf text;
  v_qn text;
  v_qo text;
  v_monster text;
  v_quest text;
begin
  select x.id into u from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1;

  -- The festivals, as before the switch.
  select string_agg(id || ' ' || kind || ' ' || starts_on || '..' || ends_on, ' | ' order by starts_on) into v_days from public.festivals;
  if v_days is distinct from 'year_end_2026 school_holiday 2026-12-05..2027-01-03 | cny_2027 cny 2027-01-30..2027-02-20 | '
    'raya_2027 raya 2027-02-09..2027-03-17 | merdeka_2027 merdeka 2027-08-24..2027-09-16 | '
    'deepavali_2027 deepavali 2027-10-20..2027-11-03 | year_end_2027 school_holiday 2027-12-04..2028-01-02' then
    v_fails := v_fails || ('festival days: ' || coalesce(v_days, 'none'));
  end if;

  -- The live year-end festival is on today (Malaysia time).
  if (now() at time zone 'Asia/Kuala_Lumpur')::date between '2026-12-05' and '2027-01-03'
     and not exists (select 1 from public.active_festivals(u) a where a.id = 'year_end_2026') then
    v_fails := v_fails || 'year_end_2026 not active'::text;
  end if;

  -- Players can read the festivals but never write them.
  if not has_table_privilege('authenticated', 'public.festivals', 'SELECT') then v_fails := v_fails || 'festivals not readable'::text; end if;
  if has_table_privilege('authenticated', 'public.festivals', 'INSERT') or has_table_privilege('authenticated', 'public.festivals', 'UPDATE')
     or has_table_privilege('authenticated', 'public.festivals', 'DELETE') then
    v_fails := v_fails || 'festivals writable'::text;
  end if;
  if has_table_privilege('authenticated', 'public.events', 'SELECT') then v_fails := v_fails || 'events readable directly'::text; end if;

  -- Status from the server's clock.
  insert into public.events (id, kind, name_en, name_ms, description_en, description_ms, starts_at, ends_at, published_at, test_only) values
    ('test_ok_draft', 'challenge', 'D', 'D', 'd', 'd', now() - interval '1 hour', now() + interval '1 hour', null, true),
    ('test_ok_soon', 'challenge', 'S', 'S', 's', 's', now() + interval '1 day', now() + interval '2 days', now(), true),
    ('test_ok_live', 'challenge', 'L', 'L', 'l', 'l', now() - interval '1 hour', now() + interval '1 hour', now(), true),
    ('test_ok_ended', 'challenge', 'E', 'E', 'e', 'e', now() - interval '1 hour', now() + interval '1 hour', now(), true);
  update public.events set ended_early_at = now() where id = 'test_ok_ended';
  select string_agg(e.id || '=' || public.event_status(e), ' ' order by e.id) into v_days from public.events e where e.id like 'test_ok_%';
  if v_days is distinct from 'test_ok_draft=draft test_ok_ended=ended test_ok_live=live test_ok_soon=upcoming' then
    v_fails := v_fails || ('status: ' || coalesce(v_days, 'none'));
  end if;

  -- Moving a festival's start moves its festival-long missions.
  insert into public.player_missions (user_id, template_id, period_start, target) values (u, 'f_cny_answers', '2027-01-30', 40)
    on conflict (user_id, template_id, period_start) do update set progress = 0 returning id into v_id;
  update public.events set starts_at = starts_at + interval '1 day' where id = 'cny_2027';
  if (select period_start from public.player_missions where id = v_id) is distinct from '2027-01-31'::date then
    v_fails := v_fails || 'festival move: mission stayed'::text;
  end if;
  if (select starts_on from public.festivals where id = 'cny_2027') is distinct from '2027-01-31'::date then
    v_fails := v_fails || 'festival move: view kept the old day'::text;
  end if;

  -- The same move done in /admin: admin_save_event on a festival changes only its dates, and its missions follow.
  select user_id into v_admin from public.admin_roles where role = 'admin' limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  perform public.admin_save_event(jsonb_build_object('id', 'cny_2027', 'starts_at', '2027-01-31T16:00:00Z', 'ends_at', '2027-02-20T16:00:00Z'));
  if (select period_start from public.player_missions where id = v_id) is distinct from '2027-02-01'::date then
    v_fails := v_fails || 'admin festival move: mission stayed'::text;
  end if;
  if (select starts_on || '..' || ends_on from public.festivals where id = 'cny_2027') is distinct from '2027-02-01..2027-02-20' then
    v_fails := v_fails || 'admin festival move: days'::text;
  end if;

  -- Counting from the game's own records, on live test-only challenges for this test account.
  update public.profiles set birth_year = 2000 where id = u;
  insert into public.player_xp (user_id, xp, level) values (u, 0, 1) on conflict (user_id) do update set xp = 0, level = 1;
  delete from public.event_contributions where user_id = u;
  insert into public.events (id, kind, name_en, name_ms, description_en, description_ms, starts_at, ends_at, published_at, test_only, min_level) values
    ('test_ok_count', 'challenge', 'C', 'C', 'c', 'c', now() - interval '1 hour', now() + interval '1 hour', now(), true, 1),
    ('test_ok_level', 'challenge', 'V', 'V', 'v', 'v', now() - interval '1 hour', now() + interval '1 hour', now(), true, 3),
    ('test_ok_old', 'challenge', 'O', 'O', 'o', 'o', now() - interval '10 days', now() - interval '8 days', now() - interval '10 days', true, 1);
  insert into public.event_objectives (event_id, idx, kind, target) values
    ('test_ok_count', 1, 'answer_correct', 5), ('test_ok_count', 2, 'lesson', 5), ('test_ok_level', 1, 'answer_correct', 5),
    ('test_ok_old', 1, 'answer_correct', 1);
  select id into v_q1 from public.questions where status = 'published' order by id limit 1;
  select id into v_q2 from public.questions where status = 'published' and id > v_q1 order by id limit 1;

  -- Duplicates: the same question right twice counts once; the same lesson finished twice counts once.
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded) values (u, v_q1, true, 0, 0), (u, v_q1, true, 0, 0);
  if (select count(*) from public.event_contributions where event_id = 'test_ok_count' and user_id = u and idx = 1) <> 1 then
    v_fails := v_fails || 'same question counted twice (or not at all)'::text;
  end if;
  select id into v_lesson from public.lessons order by id limit 1;
  for i in 1..2 loop
    insert into public.lesson_attempts (user_id, lesson_id) values (u, v_lesson) returning id into v_att;
    update public.lesson_attempts set status = 'completed' where id = v_att;
  end loop;
  if (select count(*) from public.event_contributions where event_id = 'test_ok_count' and user_id = u and idx = 2) <> 1 then
    v_fails := v_fails || 'same lesson counted twice (or not at all)'::text;
  end if;

  -- Eligible from now on: below the level nothing counts; after reaching it, only new play counts.
  if exists (select 1 from public.event_contributions where event_id = 'test_ok_level' and user_id = u) then
    v_fails := v_fails || 'counted below the level'::text;
  end if;
  update public.player_xp set level = 3 where user_id = u;
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded) values (u, v_q2, true, 0, 0);
  if (select count(*) from public.event_contributions where event_id = 'test_ok_level' and user_id = u) <> 1 then
    v_fails := v_fails || 'eligible from now on: not exactly 1'::text;
  end if;

  -- Each kind of goal counts only its own activity: a topic, a subject, an island's monsters, a harvest, a story quest.
  insert into public.events (id, kind, name_en, name_ms, description_en, description_ms, starts_at, ends_at, published_at, test_only) values
    ('test_ok_kinds', 'challenge', 'Kinds', 'Jenis', 'Every kind.', 'Setiap jenis.', now() - interval '1 hour', now() + interval '1 hour', now(), true),
    ('test_ok_kinds2', 'challenge', 'Kinds 2', 'Jenis 2', 'More kinds.', 'Lagi jenis.', now() - interval '1 hour', now() + interval '1 hour', now(), true);
  insert into public.event_objectives (event_id, idx, kind, subject_id, topic, island_id, target) values
    ('test_ok_kinds', 1, 'answer_topic', 'mathematics', 'Fractions', null, 5),
    ('test_ok_kinds', 2, 'defeat_island', null, null, 'mathematics_mountains', 5),
    ('test_ok_kinds', 3, 'harvest', null, null, null, 5),
    ('test_ok_kinds2', 1, 'answer_subject', 'mathematics', null, null, 5),
    ('test_ok_kinds2', 2, 'story_quest', null, null, null, 5);
  select id into v_qf from public.questions where status = 'published' and subject_id = 'mathematics' and topic = 'Fractions' order by id limit 1;
  select id into v_qn from public.questions where status = 'published' and subject_id = 'mathematics' and topic <> 'Fractions' order by id limit 1;
  select id into v_qo from public.questions where status = 'published' and subject_id <> 'mathematics' order by id limit 1;
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded) values
    (u, v_qf, true, 0, 0), (u, v_qn, true, 0, 0), (u, v_qo, true, 0, 0);
  for v_monster in select m from (select min(id) m from public.monsters where island_id = 'mathematics_mountains'
                                  union all select min(id) from public.monsters where island_id <> 'mathematics_mountains') x loop
    insert into public.encounters (user_id, monster_id, monster_hp) values (u, v_monster, 10) returning id into v_id;
    update public.encounters set status = 'won' where id = v_id;
  end loop;
  delete from public.harvest_cooldowns where user_id = u;
  insert into public.harvest_cooldowns (user_id, place, x, y, ready_at) values (u, 'greenhaven', 1, 1, now() + interval '1 hour');
  select id into v_quest from public.story_quests order by id limit 1;
  delete from public.story_progress where user_id = u and quest_id = v_quest;
  insert into public.story_progress (user_id, quest_id, completed_at) values (u, v_quest, now());
  select string_agg(c.event_id || '/' || c.idx || '=' || c.n, ' ' order by c.event_id, c.idx) into v_days from (
    select event_id, idx, count(*) n from public.event_contributions where user_id = u and event_id like 'test_ok_kinds%' group by 1, 2) c;
  if v_days is distinct from 'test_ok_kinds/1=1 test_ok_kinds/2=1 test_ok_kinds/3=1 test_ok_kinds2/1=2 test_ok_kinds2/2=1' then
    v_fails := v_fails || ('goal kinds: ' || coalesce(v_days, 'none'));
  end if;

  -- The hub shows an event's name and description in the language the player asks for (Malay, else English).
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  begin
    select string_agg(l || ' ' || (x ->> 'name') || ' / ' || (x ->> 'description'), ' | ' order by l) into v_msg
    from unnest(array['en', 'ms']) l, jsonb_array_elements(public.my_events(l) -> 'live') x where x ->> 'id' = 'test_ok_kinds';
  exception when others then v_msg := sqlerrm;
  end;
  if v_msg is distinct from 'en Kinds / Every kind. | ms Jenis / Setiap jenis.' then v_fails := v_fails || ('language: ' || coalesce(v_msg, 'missing')); end if;

  -- A player who can no longer take part (here: back below the level) still sees the event they've played in.
  update public.player_xp set level = 1 where user_id = u;
  if not exists (select 1 from jsonb_array_elements(public.my_events() -> 'live') x where x ->> 'id' = 'test_ok_level') then
    v_fails := v_fails || 'played event hidden once the player can no longer take part'::text;
  end if;

  -- A draft can't be claimed.
  begin
    perform public.claim_event_reward('test_ok_draft');
    v_msg := 'claimed';
  exception when others then v_msg := sqlerrm;
  end;
  if v_msg is distinct from 'Not your event' then v_fails := v_fails || ('draft claim: ' || v_msg); end if;

  -- The claim window: complete, but ended 8 days ago.
  insert into public.event_contributions (event_id, user_id, idx, source) values ('test_ok_old', u, 1, 'q:' || v_q1);
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  begin
    perform public.claim_event_reward('test_ok_old');
    v_msg := 'claimed';
  exception when others then v_msg := sqlerrm;
  end;
  if v_msg is distinct from 'This event is over' then v_fails := v_fails || ('claim window: ' || v_msg); end if;
  if not exists (select 1 from jsonb_array_elements(public.my_events() -> 'past') x
                 where x ->> 'id' = 'test_ok_old' and (x ->> 'complete')::boolean and not (x ->> 'can_claim')::boolean) then
    v_fails := v_fails || 'claim window: past entry missing or claimable'::text;
  end if;

  raise exception 'events-ok: ok=% fails=% (rolled back)', cardinality(v_fails) = 0, v_fails;
end $$;
