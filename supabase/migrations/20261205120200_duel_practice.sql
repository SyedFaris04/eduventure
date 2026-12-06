-- Phase 2 (L3): duel answers count as practice (decision #91). answer_duel as in 20261130150000_duels.sql, plus the
-- practice step after the answer is marked. Only a player who answers reaches it, so an unanswered round never counts.

create table public.duel_practice (
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id text not null,
  day date not null,
  primary key (user_id, question_id, day)
);
alter table public.duel_practice enable row level security;
revoke all on public.duel_practice from anon, authenticated;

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
  -- Practice, never a reward (decision #91): the same mastery and memory-timer update a battle answer makes, once per
  -- question per player per local day, so duels can't farm mastery. No XP, gold, rating, missions, streak or pet.
  insert into public.duel_practice (user_id, question_id, day) values (v_uid, v_r.question_id, public.local_today(v_uid))
  on conflict do nothing;
  if found then
    perform public.record_mastery(v_uid, q.subject_id, q.topic, v_correct) from public.questions q where q.id = v_r.question_id;
  end if;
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

-- The once-a-day rule only needs today's rows (and yesterday's, across time zones).
create or replace function public.tidy_duel_practice() returns void
language sql security definer set search_path = '' as $$
  delete from public.duel_practice where day < current_date - 2
$$;
revoke execute on function public.tidy_duel_practice() from public, anon, authenticated;
select cron.schedule('tidy-duel-practice', '25 19 * * *', 'select public.tidy_duel_practice()');
