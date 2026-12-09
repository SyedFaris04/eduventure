-- Run: npx supabase db query --remote --yes -f tests/sql/analytics-ok.sql → the run ends with the error
-- "analytics-ok: ok=t fails={}". The block always raises at the end, so every row it writes is rolled back.
-- Phase 9 (decision #98): level-ups and frame-rate readings are daily totals of real players only. u1 plays a real
-- player (its test mark is removed and its account made now, inside this rolled-back block); u2 stays a test player.
do $$
declare
  u1 uuid;
  u2 uuid;
  v_day date := (now() at time zone 'Asia/Kuala_Lumpur')::date;
  v_fails text[] := '{}';
  v_before int[];
  v_after int[];
  v_n int;
  v_msg text;
  c record;
begin
  select x.id into u1 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1;
  select x.id into u2 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1 offset 1;

  if to_regprocedure('public.mastery_level(integer, numeric, numeric)') is null or to_regclass('public.level_ups') is null then
    raise exception 'analytics-ok: ok=false fails=% (rolled back)', array['mastery_level or level_ups missing'];
  end if;

  update auth.users set raw_user_meta_data = raw_user_meta_data - 'test', created_at = now() where id = u1;
  delete from public.topic_mastery where user_id in (u1, u2) and topic like 'zz analytics %';

  -- The six levels, the same cases src/features/learning/masteryCases.test.ts checks against the app's masteryLevel.
  for c in
    select * from (values
      -- level cases start
      (0, 0.5, 1, 'not_started'),
      (2, 0.75, 1, 'exploring'),
      (3, 0.4, 1, 'learning'),
      (3, 0.6, 1, 'improving'),
      (4, 0.75, 3, 'confident'),
      (4, 0.75, 2.99, 'improving'),
      (6, 0.85, 7, 'mastered'),
      (5, 0.9, 7, 'confident'),
      (6, 0.85, 6.99, 'confident'),
      (6, 0.84, 7, 'confident'),
      (10, 0.59, 30, 'learning')
      -- level cases end
    ) v(attempts, mastery, strength_days, level)
  loop
    if public.mastery_level(c.attempts, c.mastery, c.strength_days) is distinct from c.level then
      v_fails := v_fails || format('level %s/%s/%s', c.attempts, c.mastery, c.strength_days);
    end if;
  end loop;

  -- Level-ups: today's totals for improving, confident and mastered.
  select array[coalesce(sum(n) filter (where level = 'improving'), 0), coalesce(sum(n) filter (where level = 'confident'), 0),
               coalesce(sum(n) filter (where level = 'mastered'), 0)]::int[]
    into v_before from public.level_ups where day = v_day;

  insert into public.topic_mastery (user_id, subject_id, topic, attempts, correct, mastery, strength_days)
  values (u1, 'science', 'zz analytics a', 3, 2, 0.6, 1);
  select array[coalesce(sum(n) filter (where level = 'improving'), 0), coalesce(sum(n) filter (where level = 'confident'), 0),
               coalesce(sum(n) filter (where level = 'mastered'), 0)]::int[]
    into v_after from public.level_ups where day = v_day;
  if v_after is distinct from array[v_before[1] + 1, v_before[2], v_before[3]] then v_fails := v_fails || 'rise counted'::text; end if;
  v_before := v_after;

  update public.topic_mastery set attempts = 4, mastery = 0.65 where user_id = u1 and topic = 'zz analytics a';
  select array[coalesce(sum(n) filter (where level = 'improving'), 0), coalesce(sum(n) filter (where level = 'confident'), 0),
               coalesce(sum(n) filter (where level = 'mastered'), 0)]::int[]
    into v_after from public.level_ups where day = v_day;
  if v_after is distinct from v_before then v_fails := v_fails || 'same level not counted'::text; end if;

  update public.topic_mastery set attempts = 5, mastery = 0.4 where user_id = u1 and topic = 'zz analytics a';
  select array[coalesce(sum(n) filter (where level = 'improving'), 0), coalesce(sum(n) filter (where level = 'confident'), 0),
               coalesce(sum(n) filter (where level = 'mastered'), 0)]::int[]
    into v_after from public.level_ups where day = v_day;
  if v_after is distinct from v_before then v_fails := v_fails || 'fall not counted'::text; end if;

  insert into public.topic_mastery (user_id, subject_id, topic, attempts, correct, mastery, strength_days)
  values (u1, 'science', 'zz analytics b', 2, 1, 0.5, 1);
  update public.topic_mastery set attempts = 3, mastery = 0.4 where user_id = u1 and topic = 'zz analytics b';
  select array[coalesce(sum(n) filter (where level = 'improving'), 0), coalesce(sum(n) filter (where level = 'confident'), 0),
               coalesce(sum(n) filter (where level = 'mastered'), 0)]::int[]
    into v_after from public.level_ups where day = v_day;
  if v_after is distinct from v_before then v_fails := v_fails || 'into learning not counted'::text; end if;

  -- Exploring straight to Confident counts once, for the level reached.
  insert into public.topic_mastery (user_id, subject_id, topic, attempts, correct, mastery, strength_days)
  values (u1, 'science', 'zz analytics c', 2, 2, 0.75, 3);
  update public.topic_mastery set attempts = 4, correct = 3 where user_id = u1 and topic = 'zz analytics c';
  select array[coalesce(sum(n) filter (where level = 'improving'), 0), coalesce(sum(n) filter (where level = 'confident'), 0),
               coalesce(sum(n) filter (where level = 'mastered'), 0)]::int[]
    into v_after from public.level_ups where day = v_day;
  if v_after is distinct from array[v_before[1], v_before[2] + 1, v_before[3]] then v_fails := v_fails || 'jump counted once'::text; end if;
  v_before := v_after;

  insert into public.topic_mastery (user_id, subject_id, topic, attempts, correct, mastery, strength_days)
  values (u2, 'science', 'zz analytics a', 3, 2, 0.6, 1);
  select array[coalesce(sum(n) filter (where level = 'improving'), 0), coalesce(sum(n) filter (where level = 'confident'), 0),
               coalesce(sum(n) filter (where level = 'mastered'), 0)]::int[]
    into v_after from public.level_ups where day = v_day;
  if v_after is distinct from v_before then v_fails := v_fails || 'test player not counted'::text; end if;

  -- Frame-rate readings, as u1 (real) and u2 (test).
  delete from public.frame_rate_noted where user_id in (u1, u2);
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);

  select coalesce(sum(n), 0) into v_n from public.frame_rates where day = v_day and platform = 'web' and device = 'phone' and quality = 'low' and band = '20_29';
  perform public.note_frame_rate('web', 'phone', 'low', 25);
  if (select coalesce(sum(n), 0) from public.frame_rates where day = v_day and platform = 'web' and device = 'phone' and quality = 'low' and band = '20_29') <> v_n + 1 then
    v_fails := v_fails || 'reading stored'::text;
  end if;

  select coalesce(sum(n), 0) into v_n from public.frame_rates where day = v_day;
  perform public.note_frame_rate('web', 'phone', 'low', 25);
  if (select coalesce(sum(n), 0) from public.frame_rates where day = v_day) <> v_n then v_fails := v_fails || '5 minutes'::text; end if;

  for c in select * from (values (19, 'under_20'), (30, '30_44'), (45, '45_plus'), (999, '45_plus')) v(fps, band) loop
    delete from public.frame_rate_noted where user_id = u1;
    select coalesce(sum(n), 0) into v_n from public.frame_rates where day = v_day and platform = 'web' and device = 'phone' and quality = 'low' and band = c.band;
    perform public.note_frame_rate('web', 'phone', 'low', c.fps);
    if (select coalesce(sum(n), 0) from public.frame_rates where day = v_day and platform = 'web' and device = 'phone' and quality = 'low' and band = c.band) <> v_n + 1 then
      v_fails := v_fails || format('band edges %s', c.fps);
    end if;
  end loop;

  perform set_config('request.jwt.claims', json_build_object('sub', u2, 'role', 'authenticated')::text, true);
  select coalesce(sum(n), 0) into v_n from public.frame_rates where day = v_day;
  perform public.note_frame_rate('web', 'phone', 'low', 25);
  if (select coalesce(sum(n), 0) from public.frame_rates where day = v_day) <> v_n then v_fails := v_fails || 'test reading dropped'::text; end if;

  v_msg := null;
  begin
    perform public.note_frame_rate('ios', 'phone', 'low', 30);
  exception when others then v_msg := sqlerrm;
  end;
  if v_msg is distinct from 'Bad reading' then v_fails := v_fails || 'bad reading'::text; end if;
  perform set_config('request.jwt.claims', '', true);

  raise exception 'analytics-ok: ok=% fails=% (rolled back)', cardinality(v_fails) = 0, v_fails;
end $$;
