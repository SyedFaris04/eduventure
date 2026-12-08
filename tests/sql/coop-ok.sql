-- Run: npx supabase db query --remote --yes -f tests/sql/coop-ok.sql → the run ends with the error
-- "coop-ok: ok=true fails={}". The block always raises at the end, so every row it writes is rolled back.
-- Team boss fights (decision #95): the rules that depend on time, and the share of the reward. A forming fight
-- begins (or is called off) after 30 seconds; a fighter unseen for 60 seconds is out; a fight nobody has looked at
-- for 90 seconds is abandoned and pays nothing; a win pays least(1, right / 8) of 150 XP and 80 gold to fighters with
-- at least 3 right answers, once per boss per day (shared with the solo fight). The three newest test accounts are
-- made adult account holders for the check (rolled back).
do $$
declare
  u1 uuid;
  u2 uuid;
  u3 uuid;
  v_fails text[] := '{}';
  v_t text;
  v_fight uuid;
  v_xp1 bigint;
  v_xp2 bigint;
  v_xp3 bigint;
  v_r jsonb;
begin
  select x.id into u1 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1;
  select x.id into u2 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1 offset 1;
  select x.id into u3 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1 offset 2;
  update public.profiles set birth_year = 2000, is_guest = false where id in (u1, u2, u3);
  delete from public.guardianships where child_id in (u1, u2, u3);
  update public.boss_runs set status = 'fled' where user_id in (u1, u2, u3) and status = 'active';

  -- Players can't read or write the fight tables; the helpers aren't theirs to call.
  foreach v_t in array array['coop_fights', 'coop_events'] loop
    if to_regclass('public.' || v_t) is null then
      v_fails := v_fails || (v_t || ' missing');
    elsif has_table_privilege('authenticated', 'public.' || v_t, 'SELECT') or has_table_privilege('anon', 'public.' || v_t, 'SELECT')
       or has_table_privilege('authenticated', 'public.' || v_t, 'INSERT') or has_table_privilege('authenticated', 'public.' || v_t, 'UPDATE') then
      v_fails := v_fails || (v_t || ' open to players');
    end if;
  end loop;
  if to_regprocedure('public.coop_move_on(uuid)') is null or to_regprocedure('public.coop_settle(uuid)') is null then
    raise exception 'coop-ok: ok=false fails=% (rolled back)', v_fails || 'coop helpers missing'::text;
  end if;
  if has_function_privilege('authenticated', 'public.coop_move_on(uuid)', 'execute')
     or has_function_privilege('authenticated', 'public.coop_settle(uuid)', 'execute')
     or has_function_privilege('authenticated', 'public.coop_need(uuid)', 'execute') then
    v_fails := v_fails || 'coop helpers callable by players'::text;
  end if;

  -- A forming fight 31 seconds old with two fighters begins, and each fighter has a question.
  insert into public.coop_fights (boss_id, leader, created_at) values ('guardian', u1, now() - interval '31 seconds') returning id into v_fight;
  insert into public.boss_runs (user_id, boss_id, coop_fight, last_seen) values (u1, 'guardian', v_fight, now()), (u2, 'guardian', v_fight, now());
  perform public.coop_move_on(v_fight);
  if (select status from public.coop_fights where id = v_fight) <> 'active' then v_fails := v_fails || 'forming 31 s, two fighters: not begun'::text; end if;
  if (select need from public.coop_fights where id = v_fight) <> 4 then v_fails := v_fails || 'two fighters: a round is not 4 hits'::text; end if;
  if exists (select 1 from public.boss_runs where coop_fight = v_fight and current_question_id is null) then
    v_fails := v_fails || 'begun without a question'::text;
  end if;

  -- An active fight: a fighter unseen for 61 seconds is out; then both unseen: the fight is lost.
  update public.boss_runs set last_seen = now() - interval '61 seconds' where coop_fight = v_fight and user_id = u2;
  perform public.coop_move_on(v_fight);
  if (select status from public.boss_runs where coop_fight = v_fight and user_id = u2) <> 'out' then v_fails := v_fails || 'unseen 61 s: not out'::text; end if;
  if not exists (select 1 from public.coop_events where fight_id = v_fight and user_id = u2 and kind = 'out') then v_fails := v_fails || 'no out event'::text; end if;
  if (select status from public.coop_fights where id = v_fight) <> 'active' then v_fails := v_fails || 'one fighter out: fight ended'::text; end if;
  update public.boss_runs set last_seen = now() - interval '61 seconds' where coop_fight = v_fight;
  perform public.coop_move_on(v_fight);
  if (select status from public.coop_fights where id = v_fight) <> 'lost' then v_fails := v_fails || 'everyone out: not lost'::text; end if;
  delete from public.boss_runs where coop_fight = v_fight;

  -- A forming fight 31 seconds old with only the leader is called off.
  insert into public.coop_fights (boss_id, leader, created_at) values ('guardian', u1, now() - interval '31 seconds') returning id into v_fight;
  insert into public.boss_runs (user_id, boss_id, coop_fight, last_seen) values (u1, 'guardian', v_fight, now());
  perform public.coop_move_on(v_fight);
  if (select status from public.coop_fights where id = v_fight) <> 'cancelled' then v_fails := v_fails || 'forming 31 s alone: not cancelled'::text; end if;
  if exists (select 1 from public.boss_runs where coop_fight = v_fight) then v_fails := v_fails || 'cancelled fight kept its runs'::text; end if;

  -- Nobody has looked for 91 seconds: abandoned, the runs end as fled, and nothing is paid.
  delete from public.boss_rewards where user_id in (u1, u2, u3) and day = public.local_today(u1);
  insert into public.coop_fights (boss_id, leader, status, round, progress, need) values ('guardian', u1, 'active', 4, 3, 4) returning id into v_fight;
  insert into public.boss_runs (user_id, boss_id, coop_fight, last_seen, right_count) values
    (u1, 'guardian', v_fight, now() - interval '91 seconds', 8), (u2, 'guardian', v_fight, now() - interval '91 seconds', 8);
  perform public.coop_move_on(v_fight);
  if (select status from public.coop_fights where id = v_fight) <> 'abandoned' then v_fails := v_fails || 'unseen 91 s: not abandoned'::text; end if;
  if exists (select 1 from public.boss_runs where coop_fight = v_fight and status <> 'fled') then v_fails := v_fails || 'abandoned runs not fled'::text; end if;
  if exists (select 1 from public.boss_rewards where user_id in (u1, u2) and day = public.local_today(u1)) then v_fails := v_fails || 'abandoned fight paid'::text; end if;
  delete from public.boss_runs where coop_fight = v_fight;

  -- A win pays by share: 8 right → 150 XP, 4 right (out, keeps the share) → 75, 2 right → nothing.
  select xp into v_xp1 from public.player_xp where user_id = u1;
  select xp into v_xp2 from public.player_xp where user_id = u2;
  select xp into v_xp3 from public.player_xp where user_id = u3;
  insert into public.coop_fights (boss_id, leader, status, round, progress, need) values ('guardian', u1, 'won', 4, 4, 4) returning id into v_fight;
  insert into public.boss_runs (user_id, boss_id, coop_fight, last_seen, right_count, status) values
    (u1, 'guardian', v_fight, now(), 8, 'active'), (u2, 'guardian', v_fight, now(), 4, 'out'), (u3, 'guardian', v_fight, now(), 2, 'active');
  perform public.coop_settle(v_fight);
  if (select xp from public.player_xp where user_id = u1) <> v_xp1 + 150 then v_fails := v_fails || '8 right: not 150 XP'::text; end if;
  if (select xp from public.player_xp where user_id = u2) <> v_xp2 + 75 then v_fails := v_fails || '4 right: not 75 XP'::text; end if;
  if (select xp from public.player_xp where user_id = u3) <> v_xp3 then v_fails := v_fails || '2 right: paid'::text; end if;
  if (select array_agg(status order by right_count desc) from public.boss_runs where coop_fight = v_fight) <> array['won', 'won', 'lost'] then
    v_fails := v_fails || ('statuses after the win: ' || (select array_agg(status order by right_count desc) from public.boss_runs where coop_fight = v_fight)::text);
  end if;
  v_r := (select coop_reward from public.boss_runs where coop_fight = v_fight and user_id = u2);
  if v_r ->> 'xp' <> '75' or v_r ->> 'gold' <> '40' or (v_r ->> 'already_today')::boolean then
    v_fails := v_fails || ('4 right reward: ' || coalesce(v_r::text, 'none'));
  end if;
  if (select coop_reward from public.boss_runs where coop_fight = v_fight and user_id = u3) is not null then v_fails := v_fails || '2 right: a reward'::text; end if;

  -- The daily limit is shared with the solo fight: today's reward for that boss already paid → nothing more.
  select xp into v_xp1 from public.player_xp where user_id = u1;
  insert into public.boss_rewards (user_id, boss_id, day, xp, gold) values (u1, 'raja_rafflesia', public.local_today(u1), 150, 80) on conflict do nothing;
  insert into public.coop_fights (boss_id, leader, status, round, progress, need) values ('raja_rafflesia', u1, 'won', 4, 4, 4) returning id into v_fight;
  insert into public.boss_runs (user_id, boss_id, coop_fight, last_seen, right_count) values (u1, 'raja_rafflesia', v_fight, now(), 8);
  perform public.coop_settle(v_fight);
  v_r := (select coop_reward from public.boss_runs where coop_fight = v_fight and user_id = u1);
  if not coalesce((v_r ->> 'already_today')::boolean, false) or v_r ->> 'xp' <> '0' then v_fails := v_fails || ('already paid today: ' || coalesce(v_r::text, 'none')); end if;
  if (select xp from public.player_xp where user_id = u1) <> v_xp1 then v_fails := v_fails || 'already paid today: XP changed'::text; end if;

  raise exception 'coop-ok: ok=% fails=% (rolled back)', cardinality(v_fails) = 0, v_fails;
end $$;
