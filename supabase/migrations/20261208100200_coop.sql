-- Team boss fights (Phase 6, decision #95; spec docs/superpowers/specs/2026-12-08-co-op-party-design.md). The party
-- leader, at a boss with a party member on the same island, starts a team fight; members on that island join within
-- 30 seconds. Each fighter answers their own questions (the solo boss's rounds and subjects) and has their own 3
-- hearts; every right answer hits the one shared boss. A round needs greatest(3, 2 × fighters still in when it
-- begins) hits. A fighter unseen for 60 seconds is out; a fight nobody has looked at for 90 seconds is abandoned.
-- A win pays each fighter with at least 3 right answers least(1, right / 8) of the solo reward, through boss_rewards
-- (one reward per boss per day, shared with the solo fight), and counts as a won boss run (story, trophies,
-- achievements). Everything runs in the database; phones poll coop_state.

create table public.coop_fights (
  id uuid primary key default gen_random_uuid(),
  party_id uuid references public.parties (id) on delete set null,
  boss_id text not null check (boss_id in ('guardian', 'raja_rafflesia', 'abacus_titan', 'glitch_golem', 'lexicon_dragon')),
  leader uuid not null references auth.users (id) on delete cascade,
  status text not null default 'forming' check (status in ('forming', 'active', 'won', 'lost', 'abandoned', 'cancelled')),
  round int not null default 1 check (round between 1 and 4),
  progress int not null default 0,
  need int not null default 3,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  ended_at timestamptz
);
-- One open fight per party.
create unique index coop_fights_one_open on public.coop_fights (party_id) where status in ('forming', 'active');
create index coop_fights_open on public.coop_fights (created_at) where status in ('forming', 'active');
create table public.coop_events (
  id bigint generated always as identity primary key,
  fight_id uuid not null references public.coop_fights (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('hit', 'out', 'emote')),
  emote text,
  created_at timestamptz not null default now()
);
create index coop_events_fight on public.coop_events (fight_id, created_at desc);
create index coop_events_emotes on public.coop_events (user_id, created_at desc) where kind = 'emote';

alter table public.boss_runs
  add column coop_fight uuid references public.coop_fights (id) on delete set null,
  add column right_count int not null default 0,
  add column last_seen timestamptz,
  add column coop_reward jsonb;
alter table public.boss_runs drop constraint boss_runs_status_check;
alter table public.boss_runs add constraint boss_runs_status_check check (status in ('active', 'won', 'lost', 'fled', 'out'));
create index boss_runs_coop on public.boss_runs (coop_fight) where coop_fight is not null;

alter table public.coop_fights enable row level security;
alter table public.coop_events enable row level security;
revoke all on public.coop_fights, public.coop_events from anon, authenticated;

------------------------------------------------------------------------------------------
-- Internal helpers
------------------------------------------------------------------------------------------

/** The island a boss stands on: the Guardian is on Greenhaven. */
create or replace function public.coop_boss_place(p_boss text) returns text
language sql stable set search_path = '' as $$
  select case when p_boss = 'guardian' then 'greenhaven' else public.boss_island(p_boss) end
$$;

/** Hits a round needs: two for each fighter still in, never fewer than 3. */
create or replace function public.coop_need(p_fight uuid) returns int
language sql stable security definer set search_path = '' as $$
  select greatest(3, 2 * count(*))::int from public.boss_runs where coop_fight = p_fight and status = 'active'
$$;

/** The fight begins: round 1 sized to the fighters, and each fighter served a first question. */
create or replace function public.coop_begin(p_fight uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_boss text;
begin
  update public.coop_fights set status = 'active', started_at = now(), round = 1, progress = 0, need = public.coop_need(p_fight)
  where id = p_fight returning boss_id into v_boss;
  update public.boss_runs set current_question_id = public.pick_boss_question(user_id, 1, v_boss), question_served_at = now(),
    hidden_options = '{}'
  where coop_fight = p_fight and status = 'active';
end $$;

/** A running fight with no fighter still in is lost. */
create or replace function public.coop_check_lost(p_fight uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.coop_fights where id = p_fight and status = 'active')
     and not exists (select 1 from public.boss_runs where coop_fight = p_fight and status = 'active') then
    update public.coop_fights set status = 'lost', ended_at = now() where id = p_fight;
    update public.boss_runs set status = 'lost', ended_at = now() where coop_fight = p_fight and status in ('active', 'out');
  end if;
end $$;

/**
 * A won fight pays: each fighter with at least 3 right answers wins their share (least(1, right / 8)) of 150 XP and
 * 80 gold, once per boss per day (boss_rewards, shared with the solo fight); everyone else has lost.
 */
create or replace function public.coop_settle(p_fight uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_boss text;
  v_run record;
  v_share numeric;
  v_xp int;
  v_gold int;
  v_paid boolean;
  v_old int;
  v_level int;
begin
  select boss_id into v_boss from public.coop_fights where id = p_fight;
  for v_run in select id, user_id, right_count from public.boss_runs where coop_fight = p_fight and status in ('active', 'out') for update loop
    if v_run.right_count >= 3 then
      v_share := least(1, v_run.right_count / 8.0);
      v_xp := round(150 * v_share)::int;
      v_gold := round(80 * v_share)::int;
      insert into public.boss_rewards (user_id, boss_id, day, xp, gold)
      values (v_run.user_id, v_boss, public.local_today(v_run.user_id), v_xp, v_gold)
      on conflict do nothing;
      v_paid := found;
      v_old := null;
      v_level := null;
      if v_paid then
        select level into v_old from public.player_xp where user_id = v_run.user_id;
        update public.player_xp set xp = xp + v_xp, level = public.level_for_xp(xp + v_xp) where user_id = v_run.user_id returning level into v_level;
        update public.player_wallets set gold = gold + v_gold where user_id = v_run.user_id;
      end if;
      update public.boss_runs set status = 'won', ended_at = now(), coop_reward = jsonb_build_object(
        'xp', case when v_paid then v_xp else 0 end, 'gold', case when v_paid then v_gold else 0 end, 'share', v_share,
        'already_today', not v_paid, 'leveled_up', coalesce(v_level > v_old, false))
      where id = v_run.id;
    else
      update public.boss_runs set status = 'lost', ended_at = now() where id = v_run.id;
    end if;
  end loop;
end $$;

/**
 * The time rules, run inside the polls: a forming fight begins after 30 seconds with two or more fighters (otherwise
 * it is called off); in a running fight nobody seen for 90 seconds → abandoned (nothing paid), a fighter unseen for
 * 60 seconds is out, and no fighter left in → lost.
 */
create or replace function public.coop_move_on(p_fight uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_f public.coop_fights;
  v_run record;
begin
  select * into v_f from public.coop_fights where id = p_fight for update;
  if not found or v_f.status not in ('forming', 'active') then return; end if;
  if v_f.status = 'forming' then
    if v_f.created_at <= now() - interval '30 seconds' then
      if (select count(*) from public.boss_runs where coop_fight = p_fight and status = 'active') >= 2 then
        perform public.coop_begin(p_fight);
      else
        update public.coop_fights set status = 'cancelled', ended_at = now() where id = p_fight;
        delete from public.boss_runs where coop_fight = p_fight;
      end if;
    end if;
    return;
  end if;
  if not exists (select 1 from public.boss_runs where coop_fight = p_fight and last_seen > now() - interval '90 seconds') then
    update public.coop_fights set status = 'abandoned', ended_at = now() where id = p_fight;
    update public.boss_runs set status = 'fled', ended_at = now() where coop_fight = p_fight and status in ('active', 'out');
    return;
  end if;
  for v_run in
    select id, user_id from public.boss_runs where coop_fight = p_fight and status = 'active' and last_seen <= now() - interval '60 seconds'
  loop
    update public.boss_runs set status = 'out' where id = v_run.id;
    insert into public.coop_events (fight_id, user_id, kind) values (p_fight, v_run.user_id, 'out');
  end loop;
  perform public.coop_check_lost(p_fight);
end $$;

/**
 * A player leaves a fight: while forming, the leader leaving calls it off and a member's place is given up; while
 * running, the player is out (keeping the right answers they gave).
 */
create or replace function public.coop_leave(p_user uuid, p_fight uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_f public.coop_fights;
begin
  select * into v_f from public.coop_fights where id = p_fight for update;
  if not found then return; end if;
  if v_f.status = 'forming' then
    if v_f.leader = p_user then
      update public.coop_fights set status = 'cancelled', ended_at = now() where id = p_fight;
      delete from public.boss_runs where coop_fight = p_fight;
    else
      delete from public.boss_runs where coop_fight = p_fight and user_id = p_user;
    end if;
  elsif v_f.status = 'active' then
    update public.boss_runs set status = 'out' where coop_fight = p_fight and user_id = p_user and status = 'active';
    if found then insert into public.coop_events (fight_id, user_id, kind) values (p_fight, p_user, 'out'); end if;
    perform public.coop_check_lost(p_fight);
  end if;
end $$;

/** Whether a player may send emotes: as my_room_card (a parent's chat-off stops them for children). */
create or replace function public.coop_can_emote(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select not (public.age_band_for((select birth_year from public.profiles where id = p_user)) in ('under13', 'unknown')
    and coalesce((select chat_mode from public.parental_settings where user_id = p_user), 'preset') = 'off')
$$;

/** What a fighter (or the leader of a fight called off) sees. */
create or replace function public.coop_view(p_fight uuid, p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'fight_id', f.id, 'boss_id', f.boss_id, 'status', f.status,
    'forming_until', f.created_at + interval '30 seconds',
    'nobody_joined', f.status = 'cancelled' and f.ended_at >= f.created_at + interval '30 seconds'
      and not exists (select 1 from public.boss_runs r where r.coop_fight = f.id),
    'round', f.round, 'rounds', 4, 'need', f.need, 'progress', f.progress,
    'fighters', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'public_id', p.public_id,
        'name', case when c.name is not null and public.name_ok(c.name) then c.name end,
        'appearance', c.appearance,
        'hearts', r.hearts, 'right', r.right_count,
        'status', case when r.status = 'out' or exists (select 1 from public.coop_events e where e.fight_id = f.id and e.user_id = r.user_id and e.kind = 'out')
                       then 'out' else 'in' end,
        'leader', r.user_id = f.leader, 'you', r.user_id = p_user) order by r.created_at, r.user_id), '[]'::jsonb)
      from public.boss_runs r
      join public.profiles p on p.id = r.user_id
      left join public.characters c on c.user_id = r.user_id
      where r.coop_fight = f.id),
    'feed', (
      select coalesce(jsonb_agg(jsonb_build_object('public_id', x.public_id, 'name', x.name, 'kind', x.kind, 'emote', x.emote, 'at', x.created_at)
                                order by x.created_at desc, x.id desc), '[]'::jsonb)
      from (
        select e.id, p.public_id, case when c.name is not null and public.name_ok(c.name) then c.name end as name, e.kind, e.emote, e.created_at
        from public.coop_events e
        join public.profiles p on p.id = e.user_id
        left join public.characters c on c.user_id = e.user_id
        where e.fight_id = f.id
        order by e.created_at desc, e.id desc
        limit 6) x),
    'you', (
      select jsonb_build_object(
        'run_id', r.id, 'hearts', r.hearts, 'right', r.right_count, 'status', r.status,
        'helpers', public.helpers_state(r.user_id, r.second_chance_used, r.fifty_used, r.hidden_options),
        'question', case when f.status = 'active' and r.status = 'active' then public.question_payload(r.current_question_id) end,
        'reward', r.coop_reward, 'won', r.status = 'won')
      from public.boss_runs r where r.coop_fight = f.id and r.user_id = p_user))
  from public.coop_fights f where f.id = p_fight
$$;

------------------------------------------------------------------------------------------
-- Starting, joining, beginning
------------------------------------------------------------------------------------------

create or replace function public.start_coop(p_boss text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_party uuid;
  v_place text;
  v_open uuid;
  v_fight uuid;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select party_id into v_party from public.party_members where user_id = v_uid;
  if v_party is not null then
    perform public.party_move_on(v_party);
    select party_id into v_party from public.party_members where user_id = v_uid;
  end if;
  if v_party is null then raise exception 'Not in a party' using errcode = 'P0001'; end if;
  if (select leader from public.parties where id = v_party) is distinct from v_uid then
    raise exception 'Only the party leader can start a team fight' using errcode = 'P0001';
  end if;
  if p_boss is null or (p_boss <> 'guardian' and public.boss_island(p_boss) is null) then
    raise exception 'Unknown boss' using errcode = '22023';
  end if;
  if p_boss <> 'guardian' and not public.unlocked(public.player_level(v_uid), 'boss', 'island_bosses') then
    raise exception 'Reach level % to challenge this boss', public.unlock_level('boss', 'island_bosses') using errcode = 'P0001';
  end if;
  v_place := public.coop_boss_place(p_boss);
  if (select place from public.party_members where user_id = v_uid) is distinct from v_place then
    raise exception 'Not on this island' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.party_members m where m.party_id = v_party and m.user_id <> v_uid and m.place = v_place
                 and m.last_seen > now() - interval '30 seconds') then
    raise exception 'Nobody in your party is here' using errcode = 'P0001';
  end if;
  for v_open in select id from public.coop_fights where party_id = v_party and status in ('forming', 'active') loop
    perform public.coop_move_on(v_open);
  end loop;
  if exists (select 1 from public.coop_fights where party_id = v_party and status in ('forming', 'active')) then
    raise exception 'Your party is already fighting' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.boss_runs where user_id = v_uid and status = 'active') then
    raise exception 'Finish your boss fight first' using errcode = 'P0001';
  end if;
  begin
    insert into public.coop_fights (party_id, boss_id, leader) values (v_party, p_boss, v_uid) returning id into v_fight;
  exception when unique_violation then
    raise exception 'Your party is already fighting' using errcode = 'P0001';
  end;
  -- The play-limit trigger on boss_runs applies here as for a solo fight.
  insert into public.boss_runs (user_id, boss_id, coop_fight, last_seen) values (v_uid, p_boss, v_fight, now());
  return public.coop_view(v_fight, v_uid);
end $$;

create or replace function public.join_coop(p_fight uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_f public.coop_fights;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select * into v_f from public.coop_fights where id = p_fight for update;
  if not found or v_f.party_id is null or v_f.party_id is distinct from (select party_id from public.party_members where user_id = v_uid) then
    raise exception 'Fight not found' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.boss_runs where coop_fight = p_fight and user_id = v_uid) then
    return public.coop_view(p_fight, v_uid);
  end if;
  if v_f.status <> 'forming' or v_f.created_at <= now() - interval '30 seconds' then
    raise exception 'Too late to join' using errcode = 'P0001';
  end if;
  if (select place from public.party_members where user_id = v_uid) is distinct from public.coop_boss_place(v_f.boss_id) then
    raise exception 'Not on this island' using errcode = 'P0001';
  end if;
  if v_f.boss_id <> 'guardian' and not public.unlocked(public.player_level(v_uid), 'boss', 'island_bosses') then
    raise exception 'Reach level % to challenge this boss', public.unlock_level('boss', 'island_bosses') using errcode = 'P0001';
  end if;
  if exists (select 1 from public.boss_runs where user_id = v_uid and status = 'active') then
    raise exception 'Finish your boss fight first' using errcode = 'P0001';
  end if;
  insert into public.boss_runs (user_id, boss_id, coop_fight, last_seen) values (v_uid, v_f.boss_id, p_fight, now());
  return public.coop_view(p_fight, v_uid);
end $$;

create or replace function public.begin_coop(p_fight uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_f public.coop_fights;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select * into v_f from public.coop_fights where id = p_fight for update;
  if not found or v_f.leader <> v_uid then raise exception 'Fight not found' using errcode = 'P0002'; end if;
  if v_f.status = 'active' then return public.coop_view(p_fight, v_uid); end if;
  if v_f.status <> 'forming' then raise exception 'This fight has ended' using errcode = 'P0001'; end if;
  if (select count(*) from public.boss_runs where coop_fight = p_fight and status = 'active') < 2 then
    raise exception 'Wait for a friend to join' using errcode = 'P0001';
  end if;
  perform public.coop_begin(p_fight);
  return public.coop_view(p_fight, v_uid);
end $$;

create or replace function public.cancel_coop(p_fight uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if not exists (select 1 from public.coop_fights where id = p_fight and leader = auth.uid()) then
    raise exception 'Fight not found' using errcode = 'P0002';
  end if;
  -- Only a forming fight is called off; one already running is left as it is.
  if exists (select 1 from public.coop_fights where id = p_fight and status = 'forming') then
    perform public.coop_leave(auth.uid(), p_fight);
  end if;
end $$;

------------------------------------------------------------------------------------------
-- Fighting
------------------------------------------------------------------------------------------

create or replace function public.answer_coop(p_fight uuid, p_answer jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_f public.coop_fights;
  v_run public.boss_runs;
  v_q public.questions;
  v_key public.question_keys;
  v_correct boolean;
  v_reason text;
  v_missions text[];
  v_second boolean := false;
  v_next_round boolean := false;
  v_xp bigint;
  v_level int;
  v_gold bigint;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  -- The fight row first, so two answers at once are counted one after the other.
  select * into v_f from public.coop_fights where id = p_fight for update;
  if not found then raise exception 'Fight not found' using errcode = 'P0002'; end if;
  select * into v_run from public.boss_runs where coop_fight = p_fight and user_id = v_uid for update;
  if not found then raise exception 'Fight not found' using errcode = 'P0002'; end if;
  if v_f.status <> 'active' then raise exception 'This fight has ended' using errcode = 'P0001'; end if;
  if v_run.status <> 'active' then raise exception 'You''re out of this fight' using errcode = 'P0001'; end if;
  if now() - v_run.question_served_at < interval '1.5 seconds' then
    raise exception 'Too fast: take a moment to read the question' using errcode = 'P0001';
  end if;

  select * into v_q from public.questions where id = v_run.current_question_id;
  select * into v_key from public.question_keys where question_id = v_q.id;
  v_correct := public.is_correct(v_q.type, v_key.answer, coalesce(p_answer, '{}'::jsonb));
  v_second := not v_correct and not v_run.second_chance_used
    and public.unlocked(public.player_level(v_uid), 'helper', 'second_chance');

  insert into public.question_attempts (user_id, encounter_id, question_id, answer, correct, xp_awarded, gold_awarded)
  values (v_uid, null, v_q.id, p_answer, v_correct, 0, 0);

  v_run.last_seen := now();
  if v_correct then
    v_run.right_count := v_run.right_count + 1;
    v_f.progress := v_f.progress + 1;
    insert into public.coop_events (fight_id, user_id, kind) values (p_fight, v_uid, 'hit');
    if v_f.progress >= v_f.need then
      if v_f.round = 4 then
        v_f.status := 'won';
        v_f.ended_at := now();
      else
        v_f.round := v_f.round + 1;
        v_f.progress := 0;
        v_next_round := true;
      end if;
    end if;
  else
    if v_second then
      v_run.second_chance_used := true; -- Second Chance: this wrong answer costs no heart
    else
      v_run.hearts := v_run.hearts - 1;
      if v_run.hearts = 0 then
        v_run.status := 'out';
        insert into public.coop_events (fight_id, user_id, kind) values (p_fight, v_uid, 'out');
      end if;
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

  v_missions := public.after_answer(v_uid, v_q.subject_id, v_q.topic, v_correct, false);

  if v_run.status = 'active' and v_f.status = 'active' then
    v_run.current_question_id := public.pick_boss_question(v_uid, v_f.round, v_f.boss_id);
    v_run.question_served_at := now();
    v_run.hidden_options := '{}';
  end if;
  update public.boss_runs set hearts = v_run.hearts, status = v_run.status, right_count = v_run.right_count, last_seen = v_run.last_seen,
    current_question_id = v_run.current_question_id, question_served_at = v_run.question_served_at,
    second_chance_used = v_run.second_chance_used, hidden_options = v_run.hidden_options
  where id = v_run.id;
  update public.coop_fights set round = v_f.round, progress = v_f.progress, status = v_f.status, ended_at = v_f.ended_at
  where id = p_fight;
  -- A new round is sized to the fighters still in when it begins.
  if v_next_round then update public.coop_fights set need = public.coop_need(p_fight) where id = p_fight; end if;
  if v_f.status = 'won' then
    perform public.coop_settle(p_fight);
  else
    perform public.coop_check_lost(p_fight);
  end if;

  select xp, level into v_xp, v_level from public.player_xp where user_id = v_uid;
  select gold into v_gold from public.player_wallets where user_id = v_uid;
  return jsonb_build_object(
    'correct', v_correct, 'correct_answer', v_key.answer, 'explanation', v_key.explanation, 'wrong_reason', v_reason,
    'missions_completed', to_jsonb(v_missions), 'second_chance', v_second,
    'totals', jsonb_build_object('xp', v_xp, 'level', v_level, 'gold', v_gold),
    'reward', (select coop_reward from public.boss_runs where id = v_run.id),
    'state', public.coop_view(p_fight, v_uid));
end $$;

create or replace function public.coop_fifty(p_fight uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_run public.boss_runs;
  v_q public.questions;
  v_hidden text[];
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select * into v_run from public.boss_runs where coop_fight = p_fight and user_id = v_uid for update;
  if not found then raise exception 'Fight not found' using errcode = 'P0002'; end if;
  if v_run.status <> 'active' or not exists (select 1 from public.coop_fights where id = p_fight and status = 'active') then
    raise exception 'This battle has already ended' using errcode = 'P0001';
  end if;
  if not public.unlocked(public.player_level(v_uid), 'helper', 'fifty') then
    raise exception 'Reach level % to use 50/50', public.unlock_level('helper', 'fifty') using errcode = 'P0001';
  end if;
  if v_run.fifty_used then raise exception '50/50 already used this battle' using errcode = 'P0001'; end if;
  select * into v_q from public.questions where id = v_run.current_question_id;
  v_hidden := public.fifty_hidden(v_q.type, v_q.options, (select answer from public.question_keys where question_id = v_q.id));
  if cardinality(v_hidden) < 2 then raise exception '50/50 needs at least two wrong options' using errcode = 'P0001'; end if;
  update public.boss_runs set fifty_used = true, fifty_question_id = v_q.id, hidden_options = v_hidden where id = v_run.id;
  return jsonb_build_object('hidden', to_jsonb(v_hidden));
end $$;

/** The six room emotes, for any fighter (in or out) while the fight is on; one every 2 seconds. */
create or replace function public.coop_emote(p_fight uuid, p_emote text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if not exists (select 1 from public.boss_runs where coop_fight = p_fight and user_id = v_uid) then
    raise exception 'Fight not found' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.coop_fights where id = p_fight and status in ('forming', 'active')) then
    raise exception 'This fight has ended' using errcode = 'P0001';
  end if;
  if p_emote is null or p_emote not in ('wave', 'cheer', 'clap', 'thumbs_up', 'good_luck', 'well_done') then
    raise exception 'Unknown emote' using errcode = '22023';
  end if;
  if not public.coop_can_emote(v_uid) then raise exception 'Chat is off' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('coop_emote:' || v_uid::text));
  if exists (select 1 from public.coop_events where user_id = v_uid and kind = 'emote' and created_at > now() - interval '2 seconds') then
    raise exception 'Too fast' using errcode = 'P0001';
  end if;
  insert into public.coop_events (fight_id, user_id, kind, emote) values (p_fight, v_uid, 'emote', p_emote);
end $$;

create or replace function public.leave_coop(p_fight uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  perform public.coop_leave(auth.uid(), p_fight);
end $$;

/** The fight as the caller sees it. The time rules run first, so a phone that slept comes back to the fight as it is. */
create or replace function public.coop_state(p_fight uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if not exists (select 1 from public.coop_fights f where f.id = p_fight
                 and (f.leader = v_uid or exists (select 1 from public.boss_runs r where r.coop_fight = f.id and r.user_id = v_uid))) then
    raise exception 'Fight not found' using errcode = 'P0002';
  end if;
  perform public.coop_move_on(p_fight);
  update public.boss_runs r set last_seen = now()
  from public.coop_fights f
  where f.id = p_fight and r.coop_fight = f.id and r.user_id = v_uid and f.status in ('forming', 'active');
  return public.coop_view(p_fight, v_uid);
end $$;

------------------------------------------------------------------------------------------
-- The solo fight: a team fight's run is not a solo run (from 20261117090004_technology_city.sql,
-- 20261116090100_unlocks.sql and 20261116012800_boss.sql)
------------------------------------------------------------------------------------------
create or replace function public.start_boss(p_boss text default 'guardian') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_run public.boss_runs;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if p_boss is null or (p_boss <> 'guardian' and public.boss_island(p_boss) is null) then
    raise exception 'Unknown boss' using errcode = '22023';
  end if;
  select * into v_run from public.boss_runs where user_id = v_uid and status = 'active';
  if found then
    if v_run.coop_fight is not null then raise exception 'You''re in a team fight' using errcode = 'P0001'; end if;
    return public.boss_state(v_run);
  end if;
  if p_boss <> 'guardian' and not public.unlocked(public.player_level(v_uid), 'boss', 'island_bosses') then
    raise exception 'Reach level % to challenge this boss', public.unlock_level('boss', 'island_bosses') using errcode = 'P0001';
  end if;
  begin
    insert into public.boss_runs (user_id, boss_id, current_question_id, question_served_at)
    values (v_uid, p_boss, public.pick_boss_question(v_uid, 1, p_boss), now())
    returning * into v_run;
  exception when unique_violation then
    select * into v_run from public.boss_runs where user_id = v_uid and status = 'active';
    if v_run.coop_fight is not null then raise exception 'You''re in a team fight' using errcode = 'P0001'; end if;
  end;
  return public.boss_state(v_run);
end $$;

create or replace function public.answer_boss(p_run uuid, p_answer jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_run public.boss_runs;
  v_q public.questions;
  v_key public.question_keys;
  v_correct boolean;
  v_reason text;
  v_missions text[];
  v_reward jsonb := null;
  v_rewarded boolean;
  v_old int;
  v_level int;
  v_xp bigint;
  v_gold bigint;
  v_second boolean := false;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select * into v_run from public.boss_runs where id = p_run and user_id = v_uid and coop_fight is null for update;
  if not found then raise exception 'Boss battle not found' using errcode = 'P0002'; end if;
  if v_run.status <> 'active' then raise exception 'This battle has already ended' using errcode = 'P0001'; end if;
  if now() - v_run.question_served_at < interval '1.5 seconds' then
    raise exception 'Too fast: take a moment to read the question' using errcode = 'P0001';
  end if;

  select * into v_q from public.questions where id = v_run.current_question_id;
  select * into v_key from public.question_keys where question_id = v_q.id;
  v_correct := public.is_correct(v_q.type, v_key.answer, coalesce(p_answer, '{}'::jsonb));
  v_second := not v_correct and not v_run.second_chance_used
    and public.unlocked(public.player_level(v_uid), 'helper', 'second_chance');

  insert into public.question_attempts (user_id, encounter_id, question_id, answer, correct, xp_awarded, gold_awarded)
  values (v_uid, null, v_q.id, p_answer, v_correct, 0, 0);

  if v_correct then
    v_run.round_progress := v_run.round_progress + 1;
    if v_run.round_progress = 3 then
      if v_run.round = 4 then v_run.status := 'won';
      else
        v_run.round := v_run.round + 1;
        v_run.round_progress := 0;
      end if;
    end if;
  else
    if v_second then
      v_run.second_chance_used := true; -- Second Chance: this wrong answer costs no heart
    else
      v_run.hearts := v_run.hearts - 1;
      if v_run.hearts = 0 then v_run.status := 'lost'; end if;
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

  v_missions := public.after_answer(v_uid, v_q.subject_id, v_q.topic, v_correct, false);

  if v_run.status = 'won' then
    insert into public.boss_rewards (user_id, boss_id, day, xp, gold)
    values (v_uid, v_run.boss_id, public.local_today(v_uid), 150, 80)
    on conflict do nothing;
    v_rewarded := found;
    if v_rewarded then
      select level into v_old from public.player_xp where user_id = v_uid;
      update public.player_xp set xp = xp + 150, level = public.level_for_xp(xp + 150) where user_id = v_uid returning xp, level into v_xp, v_level;
      update public.player_wallets set gold = gold + 80 where user_id = v_uid returning gold into v_gold;
    end if;
    v_reward := jsonb_build_object('xp', case when v_rewarded then 150 else 0 end, 'gold', case when v_rewarded then 80 else 0 end,
      'already_today', not v_rewarded, 'leveled_up', coalesce(v_level > v_old, false));
  end if;

  if v_run.status = 'active' then
    v_run.current_question_id := public.pick_boss_question(v_uid, v_run.round, v_run.boss_id);
    v_run.question_served_at := now();
    v_run.hidden_options := '{}';
  else
    v_run.ended_at := now();
  end if;

  update public.boss_runs set round = v_run.round, round_progress = v_run.round_progress, hearts = v_run.hearts, status = v_run.status,
    current_question_id = v_run.current_question_id, question_served_at = v_run.question_served_at, ended_at = v_run.ended_at,
    second_chance_used = v_run.second_chance_used, hidden_options = v_run.hidden_options
  where id = v_run.id returning * into v_run;

  select xp into v_xp from public.player_xp where user_id = v_uid;
  select level into v_level from public.player_xp where user_id = v_uid;
  select gold into v_gold from public.player_wallets where user_id = v_uid;

  return jsonb_build_object(
    'correct', v_correct, 'correct_answer', v_key.answer, 'explanation', v_key.explanation, 'wrong_reason', v_reason,
    'reward', v_reward, 'missions_completed', to_jsonb(v_missions), 'second_chance', v_second,
    'totals', jsonb_build_object('xp', v_xp, 'level', v_level, 'gold', v_gold),
    'state', public.boss_state(v_run));
end $$;

create or replace function public.use_boss_fifty(p_run uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_run public.boss_runs;
  v_q public.questions;
  v_hidden text[];
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select * into v_run from public.boss_runs where id = p_run and user_id = v_uid and coop_fight is null for update;
  if not found then raise exception 'Boss battle not found' using errcode = 'P0002'; end if;
  if v_run.status <> 'active' then raise exception 'This battle has already ended' using errcode = 'P0001'; end if;
  if not public.unlocked(public.player_level(v_uid), 'helper', 'fifty') then
    raise exception 'Reach level % to use 50/50', public.unlock_level('helper', 'fifty') using errcode = 'P0001';
  end if;
  if v_run.fifty_used then raise exception '50/50 already used this battle' using errcode = 'P0001'; end if;
  select * into v_q from public.questions where id = v_run.current_question_id;
  v_hidden := public.fifty_hidden(v_q.type, v_q.options, (select answer from public.question_keys where question_id = v_q.id));
  if cardinality(v_hidden) < 2 then raise exception '50/50 needs at least two wrong options' using errcode = 'P0001'; end if;
  update public.boss_runs set fifty_used = true, fifty_question_id = v_q.id, hidden_options = v_hidden where id = v_run.id;
  return jsonb_build_object('hidden', to_jsonb(v_hidden));
end $$;

create or replace function public.flee_boss(p_run uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.boss_runs set status = 'fled', ended_at = now() where id = p_run and user_id = auth.uid() and status = 'active' and coop_fight is null;
end $$;

------------------------------------------------------------------------------------------
-- Parties learn about fights (from 20261208100000_party.sql)
------------------------------------------------------------------------------------------
create or replace function public.party_leave_user(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_party uuid;
  v_fight uuid;
begin
  -- Leaving the party is leaving its fight (decision #95).
  for v_fight in select r.coop_fight from public.boss_runs r join public.coop_fights f on f.id = r.coop_fight
                 where r.user_id = p_user and f.status in ('forming', 'active') loop
    perform public.coop_leave(p_user, v_fight);
  end loop;
  delete from public.party_members where user_id = p_user returning party_id into v_party;
  if v_party is not null then perform public.party_settle(v_party); end if;
end $$;

create or replace function public.my_party(p_place text default null, p_slot int default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_party uuid;
  v_leader uuid;
  v_party_json jsonb := null;
  v_open uuid;
  v_fight public.coop_fights;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select party_id into v_party from public.party_members where user_id = v_uid;
  if v_party is not null then
    update public.party_members set last_seen = now(),
      place = case when p_place in ('greenhaven', 'science_island', 'mathematics_mountains', 'technology_city', 'language_kingdom') then p_place end,
      slot = case when p_slot between 0 and 49 then p_slot end
    where user_id = v_uid;
    perform public.party_move_on(v_party);
    select party_id into v_party from public.party_members where user_id = v_uid;
  end if;
  if v_party is not null then
    for v_open in select id from public.coop_fights where party_id = v_party and status in ('forming', 'active') loop
      perform public.coop_move_on(v_open);
    end loop;
    select * into v_fight from public.coop_fights where party_id = v_party and status in ('forming', 'active') limit 1;
    select leader into v_leader from public.parties where id = v_party;
    v_party_json := jsonb_build_object(
      'id', v_party,
      'can_say', public.chat_level(v_uid) <> 'none',
      'fight', case when v_fight.id is not null then jsonb_build_object(
        'id', v_fight.id, 'boss_id', v_fight.boss_id, 'status', v_fight.status,
        'forming_until', v_fight.created_at + interval '30 seconds',
        'joined', exists (select 1 from public.boss_runs r where r.coop_fight = v_fight.id and r.user_id = v_uid),
        'leader', v_fight.leader = v_uid) end,
      'members', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'public_id', p.public_id,
          'name', case when c.name is not null and public.name_ok(c.name) then c.name end,
          'appearance', c.appearance,
          'leader', m.user_id = v_leader,
          'online', m.last_seen > now() - interval '30 seconds',
          'place', m.place,
          'slot', m.slot,
          'you', m.user_id = v_uid) order by m.joined_at, m.user_id), '[]'::jsonb)
        from public.party_members m
        join public.profiles p on p.id = m.user_id
        left join public.characters c on c.user_id = m.user_id
        where m.party_id = v_party),
      'lines', case when public.chat_level(v_uid) = 'none' then '[]'::jsonb else (
        select coalesce(jsonb_agg(jsonb_build_object(
          'public_id', l.public_id, 'name', l.name, 'line', l.line, 'at', l.created_at) order by l.created_at desc), '[]'::jsonb)
        from (
          select p.public_id, case when c.name is not null and public.name_ok(c.name) then c.name end as name, pl.line, pl.created_at
          from public.party_lines pl
          join public.profiles p on p.id = pl.user_id
          left join public.characters c on c.user_id = pl.user_id
          where pl.party_id = v_party and pl.created_at > now() - interval '1 day'
          order by pl.created_at desc
          limit 5) l) end);
  end if;
  return jsonb_build_object(
    'party', v_party_json,
    'invites', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'invite_id', i.id,
        'from', jsonb_build_object('public_id', p.public_id, 'name', case when c.name is not null and public.name_ok(c.name) then c.name end),
        'expires_at', i.created_at + interval '2 minutes') order by i.created_at), '[]'::jsonb)
      from public.party_invites i
      join public.profiles p on p.id = i.from_user
      left join public.characters c on c.user_id = i.from_user
      where i.to_user = v_uid and i.status = 'waiting' and i.party_id is not null and i.created_at > now() - interval '2 minutes'));
end $$;

create or replace function public.tidy_party() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_party uuid;
  v_fight uuid;
begin
  delete from public.party_lines where created_at < now() - interval '1 day';
  delete from public.party_invites where created_at < now() - interval '1 day';
  for v_party in select id from public.parties loop
    perform public.party_move_on(v_party);
  end loop;
  for v_fight in select id from public.coop_fights where status in ('forming', 'active') loop
    perform public.coop_move_on(v_fight);
  end loop;
end $$;

------------------------------------------------------------------------------------------
-- Better together (from 20261207110000_expedition.sql)
------------------------------------------------------------------------------------------
insert into public.achievements (id, category, goal, sort) values
  ('better_together', 'social', 1, 26);

create or replace function public.achievement_progress(p_user uuid) returns table (id text, progress int)
language sql stable security definer set search_path = '' as $$
  with done as (select quest_id from public.story_progress where user_id = p_user and completed_at is not null),
       wins as (select monster_id from public.encounters where user_id = p_user and status = 'won'),
       mastered as (select subject_id from public.topic_mastery
                    where user_id = p_user and mastery >= 0.85 and attempts >= 6 and strength_days >= 7)
  select 'first_adventure', (select count(*) from done where quest_id = 'gh_arrival')::int
  union all select 'chapter_one', (select count(*) from done where quest_id = 'gh_voyage')::int
  union all select 'island_explorer', (select count(*) from unnest(array['greenhaven', 'science_island', 'mathematics_mountains', 'technology_city', 'language_kingdom']) p
                                       where exists (select 1 from wins w where w.monster_id = any (public.story_monsters(p))))::int
  union all select 'forest_guardian', (select count(*) from done where quest_id = 'sc_rafflesia')::int
  union all select 'first_answers', (select count(*) from public.question_attempts where user_id = p_user and correct)::int
  union all select 'bookworm', (select count(*) from public.lesson_rewards where user_id = p_user)::int
  union all select 'code_master', (select (count(*) > 0 and count(*) = count(r.lesson_id))::int
                                   from public.lessons l left join public.lesson_rewards r on r.lesson_id = l.id and r.user_id = p_user
                                   where l.course_id = 'python-basics' and l.status <> 'rejected')
  union all select 'math_genius', (select count(*) from mastered where subject_id = 'mathematics')::int
  union all select 'perfect_scholar', (select count(*) from mastered)::int
  union all select 'week_streak', coalesce((public.streak_from_days(
              array(select day from public.learning_days where user_id = p_user),
              coalesce((select max(day) from public.learning_days where user_id = p_user), current_date)) ->> 'best')::int, 0)
  union all select 'monster_hunter', (select count(*) from wins)::int
  union all select 'monster_master', (select count(*) from wins)::int
  union all select 'boss_slayer', (select count(*) from public.boss_runs where user_id = p_user and status = 'won')::int
  union all select 'all_bosses', (select count(distinct boss_id) from public.boss_runs where user_id = p_user and status = 'won')::int
  union all select 'pet_master', (select count(*) from public.player_pets where user_id = p_user and stage = 'adult')::int
  union all select 'collector', (select count(*) from public.player_items where user_id = p_user)::int
  union all select 'island_builder', (select count(*) from public.island_items where user_id = p_user)::int
  union all select 'team_player', (select count(distinct (place, project)) from public.camp_contributions where user_id = p_user)::int
  union all select 'festival_friend', (select count(*) from public.player_items i join public.shop_items s on s.id = i.item_id
                                       where i.user_id = p_user and s.festival_kind is not null)::int
  union all select 'maths_explorer', public.field_topics_improving(p_user, 'mathematics_mountains')
  union all select 'science_explorer', public.field_topics_improving(p_user, 'science_island')
  union all select 'tech_explorer', public.field_topics_improving(p_user, 'technology_city')
  union all select 'language_explorer', public.field_topics_improving(p_user, 'language_kingdom')
  union all select 'treasure_hunter', (select count(*) from public.player_chests where user_id = p_user)::int
  union all select 'treasure_seeker', (select count(*) from public.event_rewards r join public.events e on e.id = r.event_id
                                       where r.user_id = p_user and e.kind = 'expedition')::int
  union all select 'better_together', (select count(*) from public.boss_runs where user_id = p_user and coop_fight is not null and status = 'won')::int
$$;

revoke execute on function public.coop_boss_place(text), public.coop_need(uuid), public.coop_begin(uuid), public.coop_check_lost(uuid),
  public.coop_settle(uuid), public.coop_move_on(uuid), public.coop_leave(uuid, uuid), public.coop_can_emote(uuid),
  public.coop_view(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.start_coop(text), public.join_coop(uuid), public.begin_coop(uuid), public.cancel_coop(uuid),
  public.answer_coop(uuid, jsonb), public.coop_fifty(uuid), public.coop_emote(uuid, text), public.leave_coop(uuid),
  public.coop_state(uuid) from public, anon;
grant execute on function public.start_coop(text), public.join_coop(uuid), public.begin_coop(uuid), public.cancel_coop(uuid),
  public.answer_coop(uuid, jsonb), public.coop_fifty(uuid), public.coop_emote(uuid, text), public.leave_coop(uuid),
  public.coop_state(uuid) to authenticated;
