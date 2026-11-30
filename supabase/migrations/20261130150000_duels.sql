-- Duels, the arena, rank titles and the weekly leaderboard (decision #78). The owner chose "Arena + weekly season" and
-- "titles from a duel rating":
-- - a duel is two players, 3 lives each, the same question for both, shown at the same moment; the first right answer
--   takes a life from the other; a wrong answer locks that player out of the round; 20 seconds a round;
-- - a friend challenge is for fun (no rating, no rewards); the arena matches two waiting players of the same age group
--   (under 13, or 13 and over) and near the same rating, and only arena duels change the rating;
-- - no made-up opponents: with nobody waiting, the search ends after a minute;
-- - titles come from the lifetime rating (Common to Legend); the leaderboard counts this week's arena points (Malaysia
--   time, from Monday), so it starts fresh each week.
-- The server runs everything, lazily: each poll of duel_state moves a duel on (rounds that timed out, the next round,
-- the end). Questions stay hidden until a round starts; the answer key only once it is over.

create table public.duels (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('friend', 'arena')),
  player_a uuid not null references auth.users (id) on delete cascade,
  player_b uuid references auth.users (id) on delete cascade,
  status text not null check (status in ('invited', 'waiting', 'active', 'done', 'declined', 'expired', 'cancelled')),
  lives_a int not null default 3,
  lives_b int not null default 3,
  round int not null default 0,
  winner uuid,
  rating_a int,
  rating_b int,
  rating_change int, -- what player A gained (B lost the same)
  created_at timestamptz not null default now(),
  started_at timestamptz,
  ended_at timestamptz
);
create index duels_a on public.duels (player_a, status);
create index duels_b on public.duels (player_b, status);
create index duels_waiting on public.duels (created_at) where kind = 'arena' and status = 'waiting';
create table public.duel_rounds (
  duel_id uuid not null references public.duels (id) on delete cascade,
  round int not null,
  question_id text not null references public.questions (id),
  starts_at timestamptz not null,
  a_answer_at timestamptz,
  a_correct boolean,
  b_answer_at timestamptz,
  b_correct boolean,
  won_by text check (won_by in ('a', 'b')),
  ended_at timestamptz,
  primary key (duel_id, round)
);
create table public.arena_ratings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  rating int not null default 1000,
  wins int not null default 0,
  losses int not null default 0,
  draws int not null default 0,
  updated_at timestamptz not null default now()
);
create table public.arena_weeks (
  user_id uuid not null references auth.users (id) on delete cascade,
  week date not null,
  points int not null default 0,
  wins int not null default 0,
  played int not null default 0,
  primary key (user_id, week)
);
create index arena_weeks_board on public.arena_weeks (week, points desc);

revoke all on public.duels, public.duel_rounds, public.arena_ratings, public.arena_weeks from anon, authenticated;
alter table public.duels enable row level security;
alter table public.duel_rounds enable row level security;
alter table public.arena_ratings enable row level security;
alter table public.arena_weeks enable row level security;

------------------------------------------------------------------------------------------
-- Ratings and titles
------------------------------------------------------------------------------------------
/** Common, Intermediate, Advanced, Expert, Master, Legend. Keep in step with src/features/duels/ranks.ts. */
create or replace function public.rank_title(p_rating int) returns text
language sql immutable set search_path = '' as $$
  select case
    when p_rating >= 1700 then 'legend'
    when p_rating >= 1500 then 'master'
    when p_rating >= 1350 then 'expert'
    when p_rating >= 1200 then 'advanced'
    when p_rating >= 1100 then 'intermediate'
    else 'common' end
$$;

create or replace function public.arena_rating(p_user uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce((select rating from public.arena_ratings where user_id = p_user), 1000)
$$;

/** This week's Monday, Malaysia time. */
create or replace function public.arena_week() returns date
language sql stable set search_path = '' as $$
  select date_trunc('week', now() at time zone 'Asia/Kuala_Lumpur')::date
$$;

create or replace function public.is_kid(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.age_band_for((select birth_year from public.profiles where id = p_user)) in ('under13', 'unknown')
$$;

------------------------------------------------------------------------------------------
-- Running a duel (internal)
------------------------------------------------------------------------------------------
/** A quick question (choice or true/false) that suits both players and hasn't come up in this duel. */
create or replace function public.duel_pick_question(p_duel uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_d public.duels;
  v_la text;
  v_lb text;
  v_drafts boolean := coalesce((select allow_draft_questions from public.app_settings), false);
  v_id text;
begin
  select * into v_d from public.duels where id = p_duel;
  select level_id into v_la from public.academic_profiles where user_id = v_d.player_a;
  select level_id into v_lb from public.academic_profiles where user_id = v_d.player_b;
  for pass in 1..3 loop
    select q.id into v_id from public.questions q
    where q.type in ('mcq', 'true_false')
      and (q.status = 'published' or (v_drafts and q.status in ('in_review', 'approved')))
      and not exists (select 1 from public.duel_rounds r where r.duel_id = p_duel and r.question_id = q.id)
      and (pass = 3
           or (pass = 1 and (v_la is null or v_la = any (q.level_ids)) and (v_lb is null or v_lb = any (q.level_ids)))
           or (pass = 2 and (v_la = any (q.level_ids) or v_lb = any (q.level_ids))))
    order by random() limit 1;
    exit when v_id is not null;
  end loop;
  if v_id is null then raise exception 'No questions are available yet' using errcode = 'P0001'; end if;
  return v_id;
end $$;

create or replace function public.duel_start_round(p_duel uuid, p_round int, p_at timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.duel_rounds (duel_id, round, question_id, starts_at) values (p_duel, p_round, public.duel_pick_question(p_duel), p_at);
  update public.duels set round = p_round where id = p_duel;
end $$;

/** Ends a duel; an arena duel that counts moves both ratings (Elo, K = 32) and this week's points. */
create or replace function public.duel_finish(p_duel uuid, p_winner uuid, p_counts boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_d public.duels;
  v_ra int;
  v_rb int;
  v_sa numeric;
  v_change int;
begin
  select * into v_d from public.duels where id = p_duel;
  update public.duels set status = 'done', winner = p_winner, ended_at = now() where id = p_duel;
  if v_d.kind <> 'arena' or not p_counts or v_d.player_b is null then return; end if;
  v_ra := public.arena_rating(v_d.player_a);
  v_rb := public.arena_rating(v_d.player_b);
  v_sa := case when p_winner = v_d.player_a then 1 when p_winner = v_d.player_b then 0 else 0.5 end;
  v_change := round(32 * (v_sa - 1 / (1 + power(10, (v_rb - v_ra) / 400.0))));
  update public.duels set rating_a = v_ra, rating_b = v_rb, rating_change = v_change where id = p_duel;
  insert into public.arena_ratings (user_id, rating, wins, losses, draws) values
    (v_d.player_a, v_ra + v_change, (v_sa = 1)::int, (v_sa = 0)::int, (v_sa = 0.5)::int),
    (v_d.player_b, v_rb - v_change, (v_sa = 0)::int, (v_sa = 1)::int, (v_sa = 0.5)::int)
  on conflict (user_id) do update set rating = excluded.rating, wins = public.arena_ratings.wins + excluded.wins,
    losses = public.arena_ratings.losses + excluded.losses, draws = public.arena_ratings.draws + excluded.draws, updated_at = now();
  insert into public.arena_weeks (user_id, week, points, wins, played) values
    (v_d.player_a, public.arena_week(), case v_sa when 1 then 3 when 0.5 then 1 else 0 end, (v_sa = 1)::int, 1),
    (v_d.player_b, public.arena_week(), case v_sa when 0 then 3 when 0.5 then 1 else 0 end, (v_sa = 0)::int, 1)
  on conflict (user_id, week) do update set points = public.arena_weeks.points + excluded.points,
    wins = public.arena_weeks.wins + excluded.wins, played = public.arena_weeks.played + excluded.played;
end $$;

/** After a round ends: the end of the duel (no lives left, or 12 rounds), or the next round in 3 seconds. */
create or replace function public.duel_after_round(p_duel uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_d public.duels;
begin
  select * into v_d from public.duels where id = p_duel;
  if v_d.lives_a = 0 or v_d.lives_b = 0 or v_d.round >= 12 then
    perform public.duel_finish(p_duel,
      case when v_d.lives_a > v_d.lives_b then v_d.player_a when v_d.lives_b > v_d.lives_a then v_d.player_b end, true);
  else
    perform public.duel_start_round(p_duel, v_d.round + 1, now() + interval '3 seconds');
  end if;
end $$;

/** Moves a duel on to now (invitations and searches run out, rounds time out, abandoned duels end) and locks it. */
create or replace function public.duel_tick(p_duel uuid) returns public.duels
language plpgsql security definer set search_path = '' as $$
declare
  v_d public.duels;
  v_r public.duel_rounds;
begin
  select * into v_d from public.duels where id = p_duel for update;
  if not found then raise exception 'No such duel' using errcode = 'P0002'; end if;
  if v_d.status in ('invited', 'waiting') and v_d.created_at < now() - interval '60 seconds' then
    update public.duels set status = 'expired', ended_at = now() where id = p_duel;
  elsif v_d.status = 'active' then
    select * into v_r from public.duel_rounds where duel_id = p_duel and round = v_d.round for update;
    if v_r.ended_at is null and now() > v_r.starts_at + interval '20 seconds' then
      if now() > v_r.starts_at + interval '90 seconds' then
        -- Nobody has looked for over a minute: both left. It ends with no winner and doesn't count.
        update public.duel_rounds set ended_at = now() where duel_id = p_duel and round = v_r.round;
        update public.duels set status = 'expired', ended_at = now() where id = p_duel;
      else
        update public.duel_rounds set ended_at = v_r.starts_at + interval '20 seconds' where duel_id = p_duel and round = v_r.round;
        perform public.duel_after_round(p_duel);
      end if;
    end if;
  end if;
  select * into v_d from public.duels where id = p_duel;
  return v_d;
end $$;

/** Moves on any open duel of this player, so a stale one never blocks a new one. */
create or replace function public.duel_tidy(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  for v_id in select id from public.duels where p_user in (player_a, player_b) and status in ('invited', 'waiting', 'active') loop
    perform public.duel_tick(v_id);
  end loop;
end $$;

create or replace function public.open_duel_of(p_user uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.duels where p_user in (player_a, player_b) and status in ('invited', 'waiting', 'active') order by created_at desc limit 1
$$;

------------------------------------------------------------------------------------------
-- Playing
------------------------------------------------------------------------------------------
create or replace function public.challenge_friend(p_public_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_other uuid;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if public.friend_reason(v_uid) is not null then raise exception 'You cannot duel right now' using errcode = '42501'; end if;
  v_other := public.friend_by_public_id(v_uid, p_public_id);
  perform public.duel_tidy(v_uid);
  perform public.duel_tidy(v_other);
  if public.open_duel_of(v_uid) is not null then raise exception 'You are already in a duel' using errcode = 'P0001'; end if;
  if public.open_duel_of(v_other) is not null then raise exception 'Your friend is busy in another duel' using errcode = 'P0001'; end if;
  if (select count(*) from public.duels where player_a = v_uid and kind = 'friend' and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Too many challenges this hour' using errcode = 'P0001';
  end if;
  insert into public.duels (kind, player_a, player_b, status) values ('friend', v_uid, v_other, 'invited') returning id into v_id;
  return jsonb_build_object('duel_id', v_id);
end $$;

create or replace function public.answer_duel_invite(p_duel uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_d public.duels;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_d := public.duel_tick(p_duel);
  if v_d.player_b is distinct from v_uid or v_d.status <> 'invited' then raise exception 'This challenge has ended' using errcode = 'P0001'; end if;
  if not p_accept then
    update public.duels set status = 'declined', ended_at = now() where id = p_duel;
    return;
  end if;
  if exists (select 1 from public.duels where v_uid in (player_a, player_b) and status in ('waiting', 'active') and id <> p_duel) then
    raise exception 'You are already in a duel' using errcode = 'P0001';
  end if;
  update public.duels set status = 'active', started_at = now() where id = p_duel;
  perform public.duel_start_round(p_duel, 1, now() + interval '3 seconds');
end $$;

/** Finds an arena opponent: someone of the same age group, near the same rating, waiting; or waits for one. */
create or replace function public.join_arena() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_reason text;
  v_open public.duels;
  v_kid boolean;
  v_rating int;
  v_found uuid;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_reason := public.friend_reason(v_uid);
  if v_reason is not null then raise exception 'You cannot join the arena: %', v_reason using errcode = '42501'; end if;
  perform public.duel_tidy(v_uid);
  select * into v_open from public.duels where id = public.open_duel_of(v_uid);
  if v_open.id is not null then
    if v_open.kind = 'arena' and v_open.status in ('waiting', 'active') then
      return jsonb_build_object('duel_id', v_open.id, 'status', v_open.status);
    end if;
    raise exception 'You are already in a duel' using errcode = 'P0001';
  end if;
  v_kid := public.is_kid(v_uid);
  v_rating := public.arena_rating(v_uid);
  -- The search widens by 10 points a second of waiting, from 200.
  select d.id into v_found from public.duels d
  where d.kind = 'arena' and d.status = 'waiting' and d.player_a <> v_uid and d.created_at > now() - interval '60 seconds'
    and public.is_kid(d.player_a) = v_kid
    and not public.blocked_between(v_uid, d.player_a)
    and public.friend_reason(d.player_a) is null
    and abs(public.arena_rating(d.player_a) - v_rating) <= 200 + 10 * extract(epoch from now() - d.created_at)
  order by d.created_at limit 1
  for update of d skip locked;
  if v_found is not null then
    update public.duels set player_b = v_uid, status = 'active', started_at = now() where id = v_found;
    perform public.duel_start_round(v_found, 1, now() + interval '3 seconds');
    return jsonb_build_object('duel_id', v_found, 'status', 'active');
  end if;
  insert into public.duels (kind, player_a, status) values ('arena', v_uid, 'waiting') returning id into v_id;
  return jsonb_build_object('duel_id', v_id, 'status', 'waiting');
end $$;

create or replace function public.answer_duel(p_duel uuid, p_round int, p_answer jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_d public.duels;
  v_r public.duel_rounds;
  v_side text;
  v_correct boolean;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_d := public.duel_tick(p_duel);
  v_side := case v_uid when v_d.player_a then 'a' when v_d.player_b then 'b' end;
  if v_side is null then raise exception 'Not your duel' using errcode = '42501'; end if;
  if v_d.status <> 'active' then raise exception 'This duel is over' using errcode = 'P0001'; end if;
  select * into v_r from public.duel_rounds where duel_id = p_duel and round = p_round for update;
  if not found or p_round <> v_d.round or v_r.ended_at is not null then raise exception 'This round is over' using errcode = 'P0001'; end if;
  if now() < v_r.starts_at then raise exception 'Not yet' using errcode = 'P0001'; end if;
  if (v_side = 'a' and v_r.a_answer_at is not null) or (v_side = 'b' and v_r.b_answer_at is not null) then
    raise exception 'Already answered' using errcode = 'P0001';
  end if;
  select public.is_correct(q.type, k.answer, p_answer) into v_correct
  from public.questions q join public.question_keys k on k.question_id = q.id where q.id = v_r.question_id;
  v_correct := coalesce(v_correct, false);
  if v_side = 'a' then
    update public.duel_rounds set a_answer_at = now(), a_correct = v_correct where duel_id = p_duel and round = p_round;
  else
    update public.duel_rounds set b_answer_at = now(), b_correct = v_correct where duel_id = p_duel and round = p_round;
  end if;
  if v_correct then
    -- The first right answer wins the round and takes a life from the other player.
    update public.duel_rounds set won_by = v_side, ended_at = now() where duel_id = p_duel and round = p_round;
    if v_side = 'a' then update public.duels set lives_b = lives_b - 1 where id = p_duel;
    else update public.duels set lives_a = lives_a - 1 where id = p_duel; end if;
    perform public.duel_after_round(p_duel);
  elsif (select a_answer_at is not null and b_answer_at is not null from public.duel_rounds where duel_id = p_duel and round = p_round) then
    update public.duel_rounds set ended_at = now() where duel_id = p_duel and round = p_round;
    perform public.duel_after_round(p_duel);
  end if;
  return jsonb_build_object('correct', v_correct);
end $$;

/** Withdraws a challenge or a search, declines an invitation, or leaves a running duel (the other player wins). */
create or replace function public.cancel_duel(p_duel uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_d public.duels;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_d := public.duel_tick(p_duel);
  if v_uid not in (v_d.player_a, coalesce(v_d.player_b, v_d.player_a)) then raise exception 'Not your duel' using errcode = '42501'; end if;
  if v_d.status in ('invited', 'waiting') then
    update public.duels set status = case when v_uid = v_d.player_b then 'declined' else 'cancelled' end, ended_at = now() where id = p_duel;
  elsif v_d.status = 'active' then
    perform public.duel_finish(p_duel, case when v_uid = v_d.player_a then v_d.player_b else v_d.player_a end, true);
  end if;
end $$;

/** Everything a player sees of a duel now; polled about once a second while it is open. */
create or replace function public.duel_state(p_duel uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_d public.duels;
  v_me text;
  v_other uuid;
  v_r public.duel_rounds;
  v_next public.duel_rounds;
  v_round jsonb;
  v_rating jsonb;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_d := public.duel_tick(p_duel);
  v_me := case v_uid when v_d.player_a then 'a' when v_d.player_b then 'b' end;
  if v_me is null then raise exception 'Not your duel' using errcode = '42501'; end if;
  v_other := case v_me when 'a' then v_d.player_b else v_d.player_a end;
  -- The round on show: the latest that has started. A round waiting to start shows only as a countdown.
  select * into v_r from public.duel_rounds where duel_id = p_duel and starts_at <= now() order by round desc limit 1;
  select * into v_next from public.duel_rounds where duel_id = p_duel and starts_at > now() order by round limit 1;
  if v_r.duel_id is not null then
    v_round := jsonb_build_object(
      'round', v_r.round,
      'ends_in_ms', greatest(0, floor(extract(epoch from (v_r.starts_at + interval '20 seconds' - now())) * 1000)),
      'question', public.question_payload(v_r.question_id),
      'my_answer', case when (case v_me when 'a' then v_r.a_answer_at else v_r.b_answer_at end) is not null
                        then jsonb_build_object('correct', case v_me when 'a' then v_r.a_correct else v_r.b_correct end) end,
      'their_answered', (case v_me when 'a' then v_r.b_answer_at else v_r.a_answer_at end) is not null,
      'won_by', case when v_r.won_by is null then null when v_r.won_by = v_me then 'me' else 'them' end,
      'ended', v_r.ended_at is not null,
      'reveal', case when v_r.ended_at is not null then
        (select jsonb_build_object('answer', k.answer, 'explanation', k.explanation) from public.question_keys k where k.question_id = v_r.question_id) end);
  end if;
  if v_d.status = 'done' and v_d.rating_change is not null then
    v_rating := case v_me
      when 'a' then jsonb_build_object('before', v_d.rating_a, 'after', v_d.rating_a + v_d.rating_change, 'title', public.rank_title(v_d.rating_a + v_d.rating_change))
      else jsonb_build_object('before', v_d.rating_b, 'after', v_d.rating_b - v_d.rating_change, 'title', public.rank_title(v_d.rating_b - v_d.rating_change)) end;
  end if;
  return jsonb_build_object(
    'id', v_d.id, 'kind', v_d.kind, 'status', v_d.status,
    'me', jsonb_build_object('lives', case v_me when 'a' then v_d.lives_a else v_d.lives_b end,
                             'title', public.rank_title(public.arena_rating(v_uid))),
    -- A friend's card has their level; an arena stranger's only the name (like the multiplayer card).
    'opponent', case when v_other is not null then
                  (case when v_d.kind = 'friend' then public.friend_card(v_uid, v_other)
                        else public.friend_card(v_uid, v_other) - 'level' end) || jsonb_build_object(
                  'lives', case v_me when 'a' then v_d.lives_b else v_d.lives_a end,
                  'title', public.rank_title(public.arena_rating(v_other))) end,
    'round', v_round,
    'next_in_ms', case when v_next.duel_id is not null then floor(extract(epoch from (v_next.starts_at - now())) * 1000) end,
    'starts_in_ms', case when v_r.duel_id is null and v_next.duel_id is not null then floor(extract(epoch from (v_next.starts_at - now())) * 1000) end,
    'winner', case when v_d.status <> 'done' then null when v_d.winner is null then 'draw' when v_d.winner = v_uid then 'me' else 'them' end,
    'rating', v_rating);
end $$;

/** Challenges waiting for me, and my own open duel (to go back to it). */
create or replace function public.my_duels() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_open public.duels;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  perform public.duel_tidy(v_uid);
  select * into v_open from public.duels where id = public.open_duel_of(v_uid);
  return jsonb_build_object(
    'invites', coalesce((select jsonb_agg(public.friend_card(v_uid, d.player_a) || jsonb_build_object('duel_id', d.id) order by d.created_at)
                         from public.duels d
                         where d.player_b = v_uid and d.status = 'invited' and not public.blocked_between(v_uid, d.player_a)), '[]'::jsonb),
    'current', case when v_open.id is not null and not (v_open.status = 'invited' and v_open.player_b = v_uid)
                    then jsonb_build_object('duel_id', v_open.id, 'kind', v_open.kind, 'status', v_open.status) end);
end $$;

/** This week's arena: the top 20 by points (3 a win, 1 a draw), each with their title, and where I stand. */
create or replace function public.arena_leaderboard() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_week date := public.arena_week();
  v_mine public.arena_weeks;
  v_reason text;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_reason := public.friend_reason(v_uid);
  select * into v_mine from public.arena_weeks where user_id = v_uid and week = v_week;
  return jsonb_build_object(
    'week', v_week,
    'ends_at', ((v_week + 7)::timestamp at time zone 'Asia/Kuala_Lumpur'),
    'can_play', v_reason is null, 'reason', v_reason,
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object('rank', b.rank, 'name', b.name, 'title', public.rank_title(b.rating), 'points', b.points,
        'wins', b.wins, 'played', b.played, 'me', b.user_id = v_uid) order by b.rank)
      from (
        select w.user_id, w.points, w.wins, w.played, public.arena_rating(w.user_id) as rating,
          case when c.name is not null and public.name_ok(c.name) then c.name end as name,
          rank() over (order by w.points desc, w.wins desc, public.arena_rating(w.user_id) desc) as rank
        from public.arena_weeks w
        left join public.characters c on c.user_id = w.user_id
        where w.week = v_week and w.played > 0
          and public.friend_reason(w.user_id) is null
          and (w.user_id = v_uid or not public.blocked_between(v_uid, w.user_id))
        order by w.points desc, w.wins desc
        limit 20) b), '[]'::jsonb),
    'me', jsonb_build_object('points', coalesce(v_mine.points, 0), 'wins', coalesce(v_mine.wins, 0), 'played', coalesce(v_mine.played, 0),
      'rating', public.arena_rating(v_uid), 'title', public.rank_title(public.arena_rating(v_uid)),
      'rank', case when v_mine.played > 0 then (select count(*) + 1 from public.arena_weeks o
                    where o.week = v_week and o.played > 0 and public.friend_reason(o.user_id) is null and o.points > v_mine.points) end));
end $$;

revoke execute on function public.arena_rating(uuid), public.is_kid(uuid), public.duel_pick_question(uuid), public.duel_start_round(uuid, int, timestamptz),
  public.duel_finish(uuid, uuid, boolean), public.duel_after_round(uuid), public.duel_tick(uuid), public.duel_tidy(uuid), public.open_duel_of(uuid)
  from public, anon, authenticated;
revoke execute on function public.challenge_friend(uuid), public.answer_duel_invite(uuid, boolean), public.join_arena(), public.answer_duel(uuid, int, jsonb),
  public.cancel_duel(uuid), public.duel_state(uuid), public.my_duels(), public.arena_leaderboard(), public.rank_title(int), public.arena_week() from public, anon;
grant execute on function public.challenge_friend(uuid), public.answer_duel_invite(uuid, boolean), public.join_arena(), public.answer_duel(uuid, int, jsonb),
  public.cancel_duel(uuid), public.duel_state(uuid), public.my_duels(), public.arena_leaderboard(), public.rank_title(int), public.arena_week() to authenticated;
