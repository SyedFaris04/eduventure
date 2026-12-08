-- Run: npx supabase db query --remote --yes -f tests/sql/expedition-ok.sql → the run ends with the error
-- "expedition-ok: ok=true fails={}". The block always raises at the end, so every row it writes is rolled back.
-- The Lost Treasure Expedition (decision #94): the clue tables are closed to players, the explorer's hat is a reward
-- the shop never sells, new clues arrive for review, and a live expedition is open to the players it is meant for. It
-- holds before and after the owner publishes the clues and schedules the first expedition.
do $$
declare
  u uuid;
  v_fails text[] := '{}';
  v_msg text;
  v_t text;
  v_real uuid;
  v_band text;
  v_j jsonb;
begin
  select x.id into u from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1;

  -- Players can't read or write the new tables; everything goes through functions.
  foreach v_t in array array['expeditions', 'expedition_clues', 'expedition_finds', 'expedition_players'] loop
    if to_regclass('public.' || v_t) is null then
      v_fails := v_fails || (v_t || ' missing');
    elsif has_table_privilege('authenticated', 'public.' || v_t, 'SELECT') or has_table_privilege('anon', 'public.' || v_t, 'SELECT')
       or has_table_privilege('authenticated', 'public.' || v_t, 'INSERT') or has_table_privilege('authenticated', 'public.' || v_t, 'UPDATE') then
      v_fails := v_fails || (v_t || ' open to players');
    end if;
  end loop;

  -- The explorer's hat is a reward only, and the shop refuses it.
  if not coalesce((select reward_only from public.shop_items where id = 'explorer_hat'), false) then
    v_fails := v_fails || 'explorer_hat not reward_only'::text;
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  begin
    perform public.buy_item('explorer_hat');
    v_fails := v_fails || 'explorer_hat bought'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'This item is a reward' then v_fails := v_fails || ('buy explorer_hat: ' || v_msg); end if;
  end;
  perform set_config('request.jwt.claims', '', true);

  -- The first expedition's five clues and its event exist. A new clue arrives for review; the owner then publishes the
  -- clues and schedules the event, so this check holds before and after (review finding: it once required the draft).
  if (select count(*) from public.expedition_clues where expedition = 'lost_treasure') <> 5 then
    v_fails := v_fails || 'lost_treasure: not 5 clues'::text;
  end if;
  if coalesce((select column_default from information_schema.columns
               where table_schema = 'public' and table_name = 'expedition_clues' and column_name = 'status'), '') not like '%review%' then
    v_fails := v_fails || 'a new clue does not arrive in review'::text;
  end if;
  if not exists (select 1 from public.events where id = 'lost_treasure_2026' and kind = 'expedition' and expedition = 'lost_treasure') then
    v_fails := v_fails || 'lost_treasure_2026: no expedition event'::text;
  end if;

  -- A published, live, test-only expedition is open to a test player.
  insert into public.events (id, kind, expedition, name_en, name_ms, description_en, description_ms, starts_at, ends_at, published_at, test_only)
    values ('test_ok_expedition', 'expedition', 'lost_treasure', 'X', 'X', 'x', 'x', now() - interval '1 hour', now() + interval '1 hour', now(), true);
  if not (select public.event_eligible(u, e) from public.events e where e.id = 'test_ok_expedition') then
    v_fails := v_fails || 'test expedition not eligible'::text;
  end if;

  -- /admin: a real expedition is scheduled only once every clue is published, and never over another one.
  perform set_config('request.jwt.claims', json_build_object('sub', (select user_id from public.admin_roles where role = 'admin' limit 1),
                                                             'role', 'authenticated')::text, true);
  update public.expedition_clues set status = 'review' where expedition = 'lost_treasure'; -- as if just written (rolled back)
  perform public.admin_publish_clue('lost_treasure', 1);
  if (select reviewed_at from public.expedition_clues where expedition = 'lost_treasure' and idx = 1) is null then
    v_fails := v_fails || 'admin_publish_clue: no reviewed_at'::text;
  end if;
  perform public.admin_save_event(jsonb_build_object('id', 'test_ok_exp_a', 'kind', 'expedition', 'expedition', 'lost_treasure',
    'test_only', false, 'starts_at', now() + interval '400 days', 'ends_at', now() + interval '407 days'));
  begin
    perform public.admin_schedule_event('test_ok_exp_a');
    v_fails := v_fails || 'scheduled with clues in review'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'Every clue must be published first' then v_fails := v_fails || ('schedule in review: ' || v_msg); end if;
  end;
  update public.expedition_clues set status = 'published' where expedition = 'lost_treasure';
  perform public.admin_schedule_event('test_ok_exp_a');
  if (select published_at from public.events where id = 'test_ok_exp_a') is null then
    v_fails := v_fails || 'not scheduled with every clue published'::text;
  end if;
  perform public.admin_save_event(jsonb_build_object('id', 'test_ok_exp_b', 'kind', 'expedition', 'expedition', 'lost_treasure',
    'test_only', false, 'starts_at', now() + interval '402 days', 'ends_at', now() + interval '409 days'));
  begin
    perform public.admin_schedule_event('test_ok_exp_b');
    v_fails := v_fails || 'two expeditions at once'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'Another expedition is on then' then v_fails := v_fails || ('overlap: ' || v_msg); end if;
  end;

  -- The report counts each age group's real players: started, finished (vault opened), came back (2+ days).
  select x.id into v_real from auth.users x join public.profiles p on p.id = x.id
    where coalesce(x.raw_user_meta_data ->> 'test', '') <> 'true' order by x.created_at limit 1;
  v_band := coalesce(nullif(public.age_band_for((select birth_year from public.profiles where id = v_real)), 'unknown'), 'under13');
  insert into public.events (id, kind, expedition, name_en, name_ms, description_en, description_ms, starts_at, ends_at, published_at)
    values ('test_ok_rep', 'expedition', 'lost_treasure', 'R', 'R', 'r', 'r', now() - interval '3 days', now() + interval '1 day', now());
  insert into public.expedition_finds (event_id, user_id, idx) values ('test_ok_rep', v_real, 1);
  insert into public.expedition_players (event_id, user_id, dig_days) values ('test_ok_rep', v_real, array[current_date - 1, current_date]);
  insert into public.event_rewards (event_id, user_id, xp, gold, item) values ('test_ok_rep', v_real, 0, 0, null);
  select b into v_j from jsonb_array_elements(public.admin_event_report('test_ok_rep') -> 'bands') b where b ->> 'band' = v_band;
  if v_j is distinct from jsonb_build_object('band', v_band, 'started', 1, 'finished', 1, 'returned', 1) then
    v_fails := v_fails || ('report: ' || coalesce(v_j::text, 'no band'));
  end if;

  -- The vault stays open 7 days after the end; digging stops at the end.
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  insert into public.events (id, kind, expedition, name_en, name_ms, description_en, description_ms, starts_at, ends_at, published_at, test_only)
    values ('test_ok_win', 'expedition', 'lost_treasure', 'W', 'W', 'w', 'w', now() - interval '20 days', now() - interval '8 days', now() - interval '21 days', true);
  insert into public.expedition_finds (event_id, user_id, idx) select 'test_ok_win', u, i from generate_series(1, 5) i;
  begin
    perform public.open_vault('test_ok_win');
    v_fails := v_fails || 'vault opened 8 days after the end'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'This expedition is over' then v_fails := v_fails || ('vault after 8 days: ' || v_msg); end if;
  end;
  update public.events set ends_at = now() - interval '2 days' where id = 'test_ok_win';
  if (public.open_vault('test_ok_win') ->> 'achievement') is distinct from 'treasure_seeker' then
    v_fails := v_fails || 'vault shut 2 days after the end'::text;
  end if;
  begin
    perform public.dig('test_ok_win', 'greenhaven', 17, 36);
    v_fails := v_fails || 'dug after the end'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'This expedition isn''t on' then v_fails := v_fails || ('dig after the end: ' || v_msg); end if;
  end;

  -- A birthday mid-expedition changes the wording and keeps the fragments (Review Focus 4).
  insert into public.events (id, kind, expedition, name_en, name_ms, description_en, description_ms, starts_at, ends_at, published_at, test_only)
    values ('test_ok_bday', 'expedition', 'lost_treasure', 'B', 'B', 'b', 'b', now() - interval '60 days', now() + interval '1 day', now() - interval '61 days', true);
  update public.profiles set birth_year = 2000 where id = u;
  insert into public.expedition_finds (event_id, user_id, idx) values ('test_ok_bday', u, 1), ('test_ok_bday', u, 2);
  update public.profiles set birth_year = 2011 where id = u;
  v_j := public.my_expedition('en');
  if v_j ->> 'id' is distinct from 'test_ok_bday' or v_j -> 'found' <> '[1, 2]'::jsonb
     or v_j #>> '{clue,text}' is distinct from (select versions #>> '{teen,en}' from public.expedition_clues where expedition = 'lost_treasure' and idx = 3) then
    v_fails := v_fails || ('birthday: ' || coalesce(v_j::text, 'null'));
  end if;

  -- A clue sent back to review while live still plays (Review Focus 2).
  update public.expedition_clues set status = 'review' where expedition = 'lost_treasure' and idx = 3;
  if public.my_expedition('en') #>> '{clue,text}' is null then v_fails := v_fails || 'clue in review: no text'::text; end if;
  if (public.dig('test_ok_bday', 'mathematics_mountains', 22, 22) ->> 'found')::boolean is not true then
    v_fails := v_fails || 'clue in review: dig found nothing'::text;
  end if;

  raise exception 'expedition-ok: ok=% fails=% (rolled back)', cardinality(v_fails) = 0, v_fails;
end $$;
