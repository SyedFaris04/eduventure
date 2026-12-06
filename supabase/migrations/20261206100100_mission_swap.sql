-- Phase 3 (decision #92): island missions and friend-visit missions count, and one swap a day.

-- bump_missions as in 20261116012700_missions_streaks.sql; an island mission counts only on its island.
create or replace function public.bump_missions(p_user uuid, p_kind text, p_subject text) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  v_done text[];
begin
  perform public.ensure_missions(p_user);
  with hit as (
    update public.player_missions m set
      progress = m.progress + 1,
      completed_at = case when m.progress + 1 >= m.target then now() else null end
    from public.mission_templates t
    where t.id = m.template_id and m.id in (select id from public.current_missions(p_user))
      and t.kind = p_kind and m.completed_at is null
      and (p_kind <> 'answer_subject' or m.subject_id is null or m.subject_id = p_subject)
      and (p_kind <> 'defeat_island' or m.island_id = p_subject)
    returning m.template_id, m.completed_at)
  select coalesce(array_agg(template_id), '{}') into v_done from hit where completed_at is not null;
  return v_done;
end $$;

-- answer_question as in 20261205120100_answer_topic.sql, plus the island mission on a win. Nothing else changes.
create or replace function public.answer_question(p_encounter uuid, p_answer jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_enc public.encounters;
  v_q public.questions;
  v_key public.question_keys;
  v_mon public.monsters;
  v_correct boolean;
  v_farmed boolean;
  v_damage int := 0;
  v_xp int := 0;
  v_gold int := 0;
  v_bonus_xp int := 0;
  v_bonus_gold int := 0;
  v_reason text;
  v_old_level int;
  v_new_level int;
  v_total_xp bigint;
  v_total_gold bigint;
  v_missions text[];
  v_second boolean := false;
  v_comeback jsonb := null;
  v_pet text;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;

  select * into v_enc from public.encounters where id = p_encounter and user_id = v_uid for update;
  if not found then raise exception 'Encounter not found' using errcode = 'P0002'; end if;
  if v_enc.status <> 'active' then raise exception 'This battle has already ended' using errcode = 'P0001'; end if;
  if now() - v_enc.question_served_at < interval '1.5 seconds' then
    raise exception 'Too fast: take a moment to read the question' using errcode = 'P0001';
  end if;

  select * into v_q from public.questions where id = v_enc.current_question_id;
  select * into v_key from public.question_keys where question_id = v_q.id;
  select * into v_mon from public.monsters where id = v_enc.monster_id;

  v_correct := public.is_correct(v_q.type, v_key.answer, coalesce(p_answer, '{}'::jsonb));
  -- The pet guessed this one: a right answer over a wrong guess teaches the pet.
  v_pet := public.pet_taught(v_enc.pet_guess, v_key.answer #>> '{}', v_correct);
  if v_pet = 'taught' then perform public.pet_award(v_uid, public.subject_branch(v_q.subject_id), 'teach'); end if;
  v_second := not v_correct and not v_enc.second_chance_used
    and public.unlocked(public.player_level(v_uid), 'helper', 'second_chance');
  v_farmed := exists (
    select 1 from public.question_attempts
    where user_id = v_uid and question_id = v_q.id and correct and created_at > now() - interval '24 hours');

  if v_correct then
    v_enc.combo := v_enc.combo + 1;
    v_damage := round((12 + 4 * v_q.difficulty) * (1 + least(v_enc.combo - 1, 5) * 0.1));
    v_enc.monster_hp := greatest(0, v_enc.monster_hp - v_damage);
    if not v_farmed then
      v_xp := 5 * v_q.difficulty;
      v_gold := 2 * v_q.difficulty;
      -- 50/50 on this question halves its XP.
      if v_enc.fifty_question_id = v_q.id then v_xp := v_xp / 2; end if;
    end if;
  else
    v_enc.combo := 0;
    if v_second then
      v_enc.second_chance_used := true; -- Second Chance: this wrong answer costs no HP
    else
      v_enc.player_hp := greatest(0, v_enc.player_hp - 10);
    end if;
    v_reason := case
      when v_q.type in ('mcq', 'true_false') then v_key.wrong ->> (p_answer ->> 'choice')
      when v_q.type = 'numeric' then (
        select m ->> 'why' from jsonb_array_elements(coalesce(v_key.mistakes, '[]'::jsonb)) m
        where coalesce(p_answer ->> 'value', '') ~ '^\s*-?\d+(\.\d+)?\s*$'
          and abs((m ->> 'value')::numeric - (p_answer ->> 'value')::numeric) <= greatest((v_key.answer ->> 'tolerance')::numeric, 0.0001)
        limit 1)
    end;
  end if;

  insert into public.question_attempts (user_id, encounter_id, question_id, answer, correct, xp_awarded, gold_awarded)
  values (v_uid, v_enc.id, v_q.id, p_answer, v_correct, v_xp, v_gold);

  if v_enc.monster_hp = 0 then
    v_enc.status := 'won';
    v_bonus_xp := v_mon.xp_reward;
    v_bonus_gold := v_mon.gold_reward;
    if v_enc.is_returning then
      -- Comeback bonus for beating a Returning monster.
      v_bonus_xp := v_bonus_xp + 20;
      v_bonus_gold := v_bonus_gold + 10;
      v_comeback := jsonb_build_object('xp', 20, 'gold', 10);
    end if;
  elsif v_enc.player_hp = 0 then
    v_enc.status := 'lost';
  end if;

  v_missions := public.after_answer(v_uid, v_q.subject_id, v_q.topic, v_correct, v_enc.status = 'won');
  if v_comeback is not null then v_missions := v_missions || public.bump_missions(v_uid, 'defeat_returning', null); end if;
  -- A won battle also counts for an island mission on the monster's island (decision #92).
  if v_enc.status = 'won' then
    v_missions := v_missions || public.bump_missions(v_uid, 'defeat_island', (select island_id from public.monsters where id = v_enc.monster_id));
  end if;

  select level into v_old_level from public.player_xp where user_id = v_uid;
  update public.player_xp
    set xp = xp + v_xp + v_bonus_xp, level = public.level_for_xp(xp + v_xp + v_bonus_xp)
    where user_id = v_uid
    returning xp, level into v_total_xp, v_new_level;
  update public.player_wallets set gold = gold + v_gold + v_bonus_gold where user_id = v_uid returning gold into v_total_gold;

  if v_enc.status = 'active' then
    v_enc.current_question_id := public.pick_question(v_uid, v_enc.monster_id);
    v_enc.question_served_at := now();
    v_enc.hidden_options := '{}';
    v_enc.pet_guess := public.pet_guess_for(v_uid, v_enc.current_question_id);
  else
    v_enc.ended_at := now();
  end if;

  update public.encounters set
    monster_hp = v_enc.monster_hp, player_hp = v_enc.player_hp, combo = v_enc.combo, status = v_enc.status,
    current_question_id = v_enc.current_question_id, question_served_at = v_enc.question_served_at,
    xp_earned = xp_earned + v_xp + v_bonus_xp, gold_earned = gold_earned + v_gold + v_bonus_gold, ended_at = v_enc.ended_at,
    second_chance_used = v_enc.second_chance_used, hidden_options = v_enc.hidden_options,
    pet_guess = case when v_enc.status = 'active' then v_enc.pet_guess end
  where id = v_enc.id
  returning * into v_enc;

  return jsonb_build_object(
    'correct', v_correct, 'correct_answer', v_key.answer, 'explanation', v_key.explanation, 'wrong_reason', v_reason,
    'damage', v_damage, 'farmed', v_correct and v_farmed, 'xp_gained', v_xp + v_bonus_xp, 'gold_gained', v_gold + v_bonus_gold,
    'bonus', jsonb_build_object('xp', v_bonus_xp, 'gold', v_bonus_gold),
    'totals', jsonb_build_object('xp', v_total_xp, 'level', v_new_level, 'gold', v_total_gold),
    'leveled_up', v_new_level > v_old_level,
    'second_chance', v_second,
    'returning_bonus', v_comeback,
    'pet', v_pet,
    'subject', v_q.subject_id, 'topic', v_q.topic,
    'missions_completed', to_jsonb(v_missions),
    'state', public.encounter_state(v_enc));
end $$;

-- visit_island as in 20261130120001_production_unlocks_visits.sql, now volatile so a friend's island can count.
create or replace function public.visit_island(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid := public.island_visit_owner(p_code);
  v_uid uuid := auth.uid();
begin
  -- A visit to a friend's island counts for the visit mission (decision #92); your own island doesn't.
  if v_owner <> v_uid and exists (select 1 from public.friendships where user_a = least(v_uid, v_owner) and user_b = greatest(v_uid, v_owner)) then
    perform public.bump_missions(v_uid, 'visit_friend', null);
  end if;
  return jsonb_build_object(
    'name', (select name from public.characters where user_id = v_owner),
    'items', coalesce((select jsonb_agg(public.island_item_json(i) order by i.id) from public.island_items i where i.user_id = v_owner), '[]'::jsonb),
    'buildings', coalesce((select jsonb_agg(jsonb_build_object('id', b.building, 'level', b.level) order by b.building)
                           from public.player_buildings b where b.user_id = v_owner), '[]'::jsonb));
end $$;

-- Trade one unfinished daily mission for another of the same pool, once per local day. Never one already in that
-- day's set, never back to the one swapped away, and only a doable one. Progress starts again.
create or replace function public.swap_mission(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_m public.player_missions;
  v_t public.mission_templates;
  v_today date;
  v_new text;
  v_subject text;
  v_island text;
  v_recent text[];
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('missions:' || v_uid::text));
  select * into v_m from public.player_missions where id = p_id and user_id = v_uid for update;
  if not found then raise exception 'Mission not found' using errcode = 'P0002'; end if;
  select * into v_t from public.mission_templates where id = v_m.template_id;
  v_today := public.local_today(v_uid);
  if v_t.period <> 'daily' or v_m.slot is null or v_m.period_start <> v_today then
    raise exception 'Only today''s missions can be swapped' using errcode = 'P0001';
  end if;
  if v_m.completed_at is not null or v_m.claimed_at is not null then
    raise exception 'Finished missions can''t be swapped' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.player_missions where user_id = v_uid and period_start = v_today and swapped_at is not null) then
    raise exception 'One swap a day' using errcode = 'P0001';
  end if;

  select o.id into v_new from public.mission_templates o
  where o.period = 'daily' and o.pool = v_t.pool and o.id <> v_m.template_id and o.id is distinct from v_m.swapped_from
    and public.mission_doable(v_uid, o.id)
    and not exists (select 1 from public.player_missions x where x.user_id = v_uid and x.period_start = v_today and x.template_id = o.id)
  order by random() limit 1;
  if v_new is null then raise exception 'Nothing to swap to' using errcode = 'P0001'; end if;

  select * into v_t from public.mission_templates where id = v_new;
  if v_t.kind = 'answer_subject' then
    select x ->> 'subject' into v_subject from jsonb_array_elements(public.topics_for(v_uid)) x order by random() limit 1;
  end if;
  if v_t.kind = 'defeat_island' then
    -- As pick_missions: an island battled on lately for the recent slot, one not battled on for the new slot.
    v_recent := public.recent_activities(v_uid);
    select s.i into v_island from (select distinct mo.island_id as i from public.monsters mo join public.islands il on il.id = mo.island_id) s
    order by (('island:' || s.i) = any (v_recent)) = (v_m.slot = 'recent') desc, random() limit 1;
  end if;
  update public.player_missions set template_id = v_new, target = v_t.target, subject_id = v_subject, island_id = v_island,
    progress = 0, swapped_from = v_m.template_id, swapped_at = now()
  where id = p_id;
  return (select x from jsonb_array_elements(public.my_missions()) x where x ->> 'id' = p_id::text);
end $$;

revoke execute on function public.swap_mission(uuid) from public, anon;
grant execute on function public.swap_mission(uuid) to authenticated;
