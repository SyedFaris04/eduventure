-- Run: npx supabase db query --remote --yes -f tests/sql/missions-ok.sql → the run ends with the error
-- "missions-ok: ok=true fails=[]". The block always raises at the end, so every row it writes is rolled back.
-- Mission rotation (decision #92) on the two newest adult test accounts: each period offers one learning, one recent and
-- one new mission, every one doable (each check calls pick_missions afresh per row: the lateral argument depends on g); impossible missions (a finished story, a visit with no visitable friend, a
-- subject with no questions) are never offered; old missions on release day aren't doubled; missions count.
do $$
declare
  u uuid;
  v_other uuid;
  v_today date;
  v_week date;
  v_fails text[] := '{}';
  r record;
  v_n int;
  v_bad int;
  v_seen boolean;
  v_subjects text[];
  v_last text;
  v_id uuid;
  v_code text;
  v_msg text;
  v_set jsonb;
begin
  select ap.user_id into u from public.academic_profiles ap join auth.users x on x.id = ap.user_id
  where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1;
  select ap.user_id into v_other from public.academic_profiles ap join auth.users x on x.id = ap.user_id
  where x.raw_user_meta_data ->> 'test' = 'true' and ap.user_id <> u order by x.created_at desc limit 1;
  update public.profiles set birth_year = 2000, multiplayer_banned = false where id in (u, v_other);
  -- The newest test accounts may have hidden themselves (the two-player test) or lost a parent's approval: make both
  -- visible adults with no blocks between them, so visiting is possible (rolled back).
  delete from public.guardianships where child_id in (u, v_other);
  update public.user_privacy_settings set visible_to_others = true where user_id in (u, v_other);
  delete from public.player_blocks where user_id in (u, v_other) or blocked_public_id in (select public_id from public.profiles where id in (u, v_other));
  update public.academic_profiles set level_id = 'primary', subject_ids = array['mathematics', 'science'] where user_id = u;
  delete from public.friendships where u in (user_a, user_b);
  v_today := public.local_today(u);
  v_week := date_trunc('week', v_today)::date;
  select coalesce(array_agg(distinct x ->> 'subject'), '{}') into v_subjects from jsonb_array_elements(public.topics_for(u)) x;

  -- One per slot, each doable, learning from the learning pool, subjects with questions, real islands.
  for i in 1..60 loop
    for r in select p.period, count(*) n, count(distinct p.template_id) templates,
                    array_agg(p.slot order by p.slot) slots,
                    bool_and(public.mission_doable(u, p.template_id)) doable,
                    bool_and((t.pool = 'learning') = (p.slot = 'learning') and t.period = p.period) pools,
                    bool_and(t.kind <> 'answer_subject' or p.subject_id = any (v_subjects)) subjects,
                    bool_and((t.kind = 'defeat_island') = (p.island_id is not null)
                             and (p.island_id is null or exists (select 1 from public.monsters m where m.island_id = p.island_id))) islands
             from (select 'daily' period, * from public.pick_missions(u, 'daily')
                   union all select 'weekly', * from public.pick_missions(u, 'weekly')) p
             join public.mission_templates t on t.id = p.template_id
             group by p.period loop
      if r.n <> 3 or r.templates <> 3 or r.slots <> array['learning', 'new', 'recent'] then v_fails := v_fails || format('slots %s %s', r.period, r.slots); end if;
      if not r.doable then v_fails := v_fails || ('not doable ' || r.period); end if;
      if not r.pools then v_fails := v_fails || ('pool ' || r.period); end if;
      if not r.subjects then v_fails := v_fails || ('subject ' || r.period); end if;
      if not r.islands then v_fails := v_fails || ('island ' || r.period); end if;
    end loop;
  end loop;

  -- A finished story: never a story mission. One quest left: its target is 1.
  insert into public.story_progress (user_id, quest_id, completed_at) select u, q.id, now() from public.story_quests q
  on conflict (user_id, quest_id) do update set completed_at = now();
  select count(*) into v_bad from generate_series(1, 60) g cross join lateral public.pick_missions(u, 'weekly' || left(g::text, 0)) p where p.template_id = 'w_story_3';
  if v_bad > 0 then v_fails := v_fails || format('story offered %s times when finished', v_bad); end if;
  select id into v_last from public.story_quests order by sort desc limit 1;
  update public.story_progress set completed_at = null where user_id = u and quest_id = v_last;
  if not public.mission_doable(u, 'w_story_3') then v_fails := v_fails || 'story not doable with a quest left'::text; end if;
  select count(*) into v_bad from generate_series(1, 60) g cross join lateral public.pick_missions(u, 'weekly' || left(g::text, 0)) p where p.template_id = 'w_story_3' and p.target <> 1;
  if v_bad > 0 then v_fails := v_fails || 'story target not 1'::text; end if;

  -- No visitable friend: never a visit mission. A friend with an open island: doable.
  select count(*) into v_bad from generate_series(1, 60) g cross join lateral public.pick_missions(u, 'daily' || left(g::text, 0)) p where p.template_id = 'd_visit_1';
  if v_bad > 0 then v_fails := v_fails || format('visit offered %s times without friends', v_bad); end if;
  insert into public.friendships (user_a, user_b) values (least(u, v_other), greatest(u, v_other));
  insert into public.island_visit_settings (user_id, code, open) values (v_other, 'QZQZQZ', true)
  on conflict (user_id) do update set open = true;
  if not public.mission_doable(u, 'd_visit_1') then v_fails := v_fails || 'visit not doable with a visitable friend'::text; end if;
  -- Visit missions are off until the friend list can open a friend's island (a code is needed today): never offered.
  select count(*) into v_bad from generate_series(1, 60) g cross join lateral public.pick_missions(u, 'daily' || left(g::text, 0)) p where p.template_id = 'd_visit_1';
  if v_bad > 0 then v_fails := v_fails || format('visit offered %s times while visits are off', v_bad); end if;

  -- No subject with questions (a Doctoral player whose subject has none): the learning mission is the right-answers one.
  update public.academic_profiles set level_id = 'doctoral', subject_ids = array['research_methods'] where user_id = u;
  if jsonb_array_length(public.topics_for(u)) > 0 then v_fails := v_fails || 'set-up: research methods has questions'::text; end if;
  select count(*) into v_bad from generate_series(1, 60) g cross join lateral public.pick_missions(u, 'daily' || left(g::text, 0)) p where p.slot = 'learning' and p.template_id <> 'd_correct_10';
  if v_bad > 0 then v_fails := v_fails || format('subject offered %s times with no subjects', v_bad); end if;
  update public.academic_profiles set level_id = 'primary', subject_ids = array['mathematics', 'science'] where user_id = u;

  -- Release day: today's old missions are kept, never doubled.
  delete from public.player_missions m using public.mission_templates t where t.id = m.template_id and m.user_id = u and t.festival_kind is null;
  insert into public.player_missions (user_id, template_id, period_start, subject_id, target) values
    (u, 'd_correct_10', v_today, null, 10), (u, 'd_defeat_3', v_today, null, 3), (u, 'd_subject_5', v_today, 'mathematics', 5);
  perform public.ensure_missions(u);
  select count(*) into v_n from public.player_missions m join public.mission_templates t on t.id = m.template_id
  where m.user_id = u and m.period_start = v_today and t.pool is not null and t.period = 'daily';
  if v_n <> 3 then v_fails := v_fails || format('release day: %s daily missions', v_n); end if;

  -- The weekly story mission counts a finished quest.
  delete from public.player_missions m using public.mission_templates t where t.id = m.template_id and m.user_id = u and t.period = 'weekly';
  insert into public.player_missions (user_id, template_id, period_start, target, slot) values (u, 'w_story_3', v_week, 3, 'recent') returning id into v_id;
  perform public.bump_missions(u, 'story_quest', null);
  if (select progress from public.player_missions where id = v_id) <> 1 then v_fails := v_fails || 'story mission did not count'::text; end if;

  -- Island missions count only on their island.
  delete from public.player_missions m using public.mission_templates t where t.id = m.template_id and m.user_id = u and t.period = 'daily';
  insert into public.player_missions (user_id, template_id, period_start, island_id, target, slot)
  values (u, 'd_island_2', v_today, 'science_island', 2, 'new') returning id into v_id;
  perform public.bump_missions(u, 'defeat_island', 'greenhaven');
  if (select progress from public.player_missions where id = v_id) <> 0 then v_fails := v_fails || 'island mission counted another island'::text; end if;
  perform public.bump_missions(u, 'defeat_island', 'science_island');
  if (select progress from public.player_missions where id = v_id) <> 1 then v_fails := v_fails || 'island mission did not count'::text; end if;

  -- Visiting a friend's island counts; visiting your own doesn't.
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  insert into public.player_missions (user_id, template_id, period_start, target, slot) values (u, 'd_visit_1', v_today, 1, 'recent') returning id into v_id;
  insert into public.island_visit_settings (user_id, code, open) values (u, 'QZQZQY', true) on conflict (user_id) do update set open = true;
  perform public.visit_island((select code from public.island_visit_settings where user_id = u));
  if (select progress from public.player_missions where id = v_id) <> 0 then v_fails := v_fails || 'own island counted as a visit'::text; end if;
  perform public.visit_island((select code from public.island_visit_settings where user_id = v_other));
  if (select progress from public.player_missions where id = v_id) <> 1 then v_fails := v_fails || 'friend visit did not count'::text; end if;

  -- Nothing to swap to: the learning mission of a player with no subject that has questions.
  update public.academic_profiles set level_id = 'doctoral', subject_ids = array['research_methods'] where user_id = u;
  delete from public.player_missions m using public.mission_templates t where t.id = m.template_id and m.user_id = u and t.period = 'daily';
  insert into public.player_missions (user_id, template_id, period_start, target, slot) values (u, 'd_correct_10', v_today, 10, 'learning') returning id into v_id;
  begin
    perform public.swap_mission(v_id);
    v_msg := 'swapped';
  exception when others then v_msg := sqlerrm;
  end;
  if v_msg is distinct from 'Nothing to swap to' then v_fails := v_fails || ('nothing to swap to: ' || v_msg); end if;
  if (select (x ->> 'can_swap')::boolean from jsonb_array_elements(public.my_missions()) x where x ->> 'id' = v_id::text) then
    v_fails := v_fails || 'can_swap true with nothing to swap to'::text;
  end if;
  update public.academic_profiles set level_id = 'primary', subject_ids = array['mathematics', 'science'] where user_id = u;

  -- One swap a day, by the player's own day: refused again that day, allowed again the next.
  update public.user_settings set timezone = 'Pacific/Pago_Pago' where user_id = u;
  delete from public.player_missions m using public.mission_templates t where t.id = m.template_id and m.user_id = u and t.period = 'daily';
  v_set := public.my_missions();
  perform public.swap_mission((select (x ->> 'id')::uuid from jsonb_array_elements(v_set) x where x ->> 'slot' = 'new' and x ->> 'period' = 'daily'));
  begin
    perform public.swap_mission((select (x ->> 'id')::uuid from jsonb_array_elements(v_set) x where x ->> 'slot' = 'recent' and x ->> 'period' = 'daily'));
    v_msg := 'swapped twice';
  exception when others then v_msg := sqlerrm;
  end;
  if v_msg is distinct from 'One swap a day' then v_fails := v_fails || ('second swap: ' || v_msg); end if;
  update public.user_settings set timezone = 'Pacific/Kiritimati' where user_id = u;
  v_set := public.my_missions();
  if not exists (select 1 from jsonb_array_elements(v_set) x where x ->> 'period' = 'daily' and x ->> 'slot' = 'recent' and (x ->> 'can_swap')::boolean) then
    v_fails := v_fails || 'no swap on the next local day'::text;
  end if;

  raise exception 'missions-ok: ok=% fails=% (rolled back)', cardinality(v_fails) = 0, v_fails;
end $$;
