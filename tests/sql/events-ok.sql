-- Run: npx supabase db query --remote --yes -f tests/sql/events-ok.sql → the run ends with the error
-- "events-ok: ok=true fails=[]". The block always raises at the end, so every row it writes is rolled back.
-- The event system (decision #93): festivals moved into events keep their days, the live one stays on, the old table
-- is a read-only view, an event's status comes from the server's clock, and moving a festival's start moves its
-- festival-long missions.
do $$
declare
  u uuid;
  v_fails text[] := '{}';
  v_days text;
  v_status text;
  v_id uuid;
  v_admin uuid;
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

  raise exception 'events-ok: ok=% fails=% (rolled back)', cardinality(v_fails) = 0, v_fails;
end $$;
