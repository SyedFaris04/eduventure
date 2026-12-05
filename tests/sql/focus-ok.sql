-- Run: npx supabase db query --remote --yes -f tests/sql/focus-ok.sql → the run ends with the error
-- "focus-ok: ok=true …". The block always raises at the end, so every row it writes is rolled back.
-- Picking a question must cost the same with a long history of old focus topics (decision #90): pick_question reads
-- the focus once per pick, from the newest row. (It once looked it up per candidate question, over the whole
-- history, and a year of focus rows made 100 picks time out.) The boost itself is tested in tests/rls/focus.test.ts.
do $$
declare
  v_user uuid;
  v_t0 timestamptz;
  v_base interval;
  v_hist interval;
  v_id text;
begin
  -- The newest test account, made a primary mathematics player for the run.
  select ap.user_id into v_user from public.academic_profiles ap join auth.users u on u.id = ap.user_id
  where u.raw_user_meta_data ->> 'test' = 'true' order by u.created_at desc limit 1;
  update public.academic_profiles set level_id = 'primary', subject_ids = array['mathematics'] where user_id = v_user;
  delete from public.learning_focus where user_id = v_user;

  v_t0 := clock_timestamp();
  for i in 1..100 loop v_id := public.pick_question(v_user, 'sproutling', false); end loop;
  v_base := clock_timestamp() - v_t0;

  -- About a year of old focus topics, all expired.
  insert into public.learning_focus (user_id, subject_id, topic, reason, set_at, expires_at)
  select v_user, 'mathematics', 'Addition', 'new', now() - g * interval '2 hours' - interval '2 days', now() - g * interval '2 hours' - interval '1 day'
  from generate_series(1, 3000) g;
  v_t0 := clock_timestamp();
  for i in 1..100 loop v_id := public.pick_question(v_user, 'sproutling', false); end loop;
  v_hist := clock_timestamp() - v_t0;

  raise exception 'focus-ok: ok=% slowdown=% base_ms=% (rolled back)',
    extract(epoch from v_hist) < 1.5 * extract(epoch from v_base) + 0.2,
    round((extract(epoch from v_hist) / nullif(extract(epoch from v_base), 0))::numeric, 2),
    round(extract(epoch from v_base)::numeric * 1000);
end $$;
