-- Run: npx supabase db query --remote --yes -f tests/sql/expedition-ok.sql → the run ends with the error
-- "expedition-ok: ok=true fails={}". The block always raises at the end, so every row it writes is rolled back.
-- The Lost Treasure Expedition (decision #94): the clue tables are closed to players, the explorer's hat is a reward
-- the shop never sells, the clues arrive for review, the expedition starts as a draft, and a live expedition is open
-- to the players it is meant for.
do $$
declare
  u uuid;
  v_fails text[] := '{}';
  v_msg text;
  v_t text;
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

  -- The clues arrive for review, and the expedition starts as a draft.
  if (select count(*) from public.expedition_clues where expedition = 'lost_treasure') <> 5 then
    v_fails := v_fails || 'lost_treasure: not 5 clues'::text;
  end if;
  if exists (select 1 from public.expedition_clues where expedition = 'lost_treasure' and status <> 'review') then
    v_fails := v_fails || 'lost_treasure: a clue is not in review'::text;
  end if;
  if not exists (select 1 from public.events where id = 'lost_treasure_2026' and kind = 'expedition'
                 and expedition = 'lost_treasure' and published_at is null) then
    v_fails := v_fails || 'lost_treasure_2026: not a draft expedition'::text;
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
  perform public.admin_publish_clue('lost_treasure', 1);
  if (select reviewed_at from public.expedition_clues where expedition = 'lost_treasure' and idx = 1) is null then
    v_fails := v_fails || 'admin_publish_clue: no reviewed_at'::text;
  end if;
  perform public.admin_save_event(jsonb_build_object('id', 'test_ok_exp_a', 'kind', 'expedition', 'expedition', 'lost_treasure',
    'test_only', false, 'starts_at', now() + interval '1 day', 'ends_at', now() + interval '8 days'));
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
    'test_only', false, 'starts_at', now() + interval '3 days', 'ends_at', now() + interval '10 days'));
  begin
    perform public.admin_schedule_event('test_ok_exp_b');
    v_fails := v_fails || 'two expeditions at once'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'Another expedition is on then' then v_fails := v_fails || ('overlap: ' || v_msg); end if;
  end;

  raise exception 'expedition-ok: ok=% fails=% (rolled back)', cardinality(v_fails) = 0, v_fails;
end $$;
