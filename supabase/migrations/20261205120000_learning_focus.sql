-- Phase 2 (L2): the topics a player can be offered, and the focus topic a suggestion sets (decision #90).
-- The suggestion itself is worked out in the app (src/features/learning/next.ts, decision #89); the server checks
-- and stores the focus and makes that topic come up 4x as often in battles, until the player's day ends or 5 answers.

-- Topics with at least one question open to the player: the same filter battles use (level, subjects, published).
create or replace function public.topics_for(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'subject', t.subject_id, 'topic', t.topic, 'island', public.topic_island(t.subject_id),
      'questions', t.n, 'objectives', to_jsonb(coalesce(t.objectives[1:3], '{}'))
    ) order by t.subject_id, t.topic), '[]'::jsonb)
  from (
    select q.subject_id, q.topic, count(*)::int as n, array_agg(distinct q.objective) as objectives
    from public.academic_profiles p
    join public.questions q on q.subject_id = any (p.subject_ids) and p.level_id = any (q.level_ids)
    where p.user_id = p_user and public.question_open_to(p_user, q.status, q.level_ids)
    group by q.subject_id, q.topic
  ) t
$$;

create or replace function public.my_topics() returns jsonb
language sql stable security definer set search_path = '' as $$
  select public.topics_for(auth.uid())
$$;

create table public.learning_focus (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id text not null,
  topic text not null,
  reason text not null check (reason in ('due', 'weakest', 'next', 'new', 'chosen')),
  set_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index learning_focus_user on public.learning_focus (user_id, set_at desc);
alter table public.learning_focus enable row level security;
revoke all on public.learning_focus from anon, authenticated;

-- The current focus: the newest unexpired row, while fewer than 5 answers on its topic since it was set and the
-- topic is still open to the player (a level or subject change drops it). Null otherwise.
create or replace function public.focus_of(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  f public.learning_focus;
  v_left int;
begin
  select * into f from public.learning_focus where user_id = p_user and expires_at > now() order by set_at desc, id desc limit 1;
  if not found then return null; end if;
  select 5 - count(*) into v_left
  from public.question_attempts a join public.questions q on q.id = a.question_id
  where a.user_id = p_user and a.created_at >= f.set_at and q.subject_id = f.subject_id and q.topic = f.topic;
  if v_left <= 0 or not public.topics_for(p_user) @> jsonb_build_array(jsonb_build_object('subject', f.subject_id, 'topic', f.topic)) then
    return null;
  end if;
  return jsonb_build_object('subject', f.subject_id, 'topic', f.topic, 'reason', f.reason,
    'island', public.topic_island(f.subject_id), 'expires_at', f.expires_at, 'left', v_left);
end $$;

create or replace function public.my_focus() returns jsonb
language sql stable security definer set search_path = '' as $$
  select public.focus_of(auth.uid())
$$;

create or replace function public.set_focus(p_subject text, p_topic text, p_reason text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_tz text;
  v_today date;
  v_ends timestamptz;
begin
  if v_uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if p_reason is null or p_reason not in ('due', 'weakest', 'next', 'new', 'chosen') then
    raise exception 'Unknown reason' using errcode = '22023';
  end if;
  if not public.topics_for(v_uid) @> jsonb_build_array(jsonb_build_object('subject', p_subject, 'topic', p_topic)) then
    raise exception 'That topic is not open to you' using errcode = 'P0001';
  end if;
  v_tz := coalesce((select timezone from public.user_settings where user_id = v_uid), 'UTC');
  v_today := public.local_today(v_uid);
  v_ends := (v_today + 1)::timestamp at time zone v_tz;
  -- One call at a time per player, so parallel calls can't pass the daily limit together.
  perform pg_advisory_xact_lock(hashtext('set_focus'), hashtext(v_uid::text));
  if (select count(*) from public.learning_focus where user_id = v_uid and set_at >= v_today::timestamp at time zone v_tz) >= 20 then
    raise exception 'Too many focus changes today' using errcode = 'P0001';
  end if;
  insert into public.learning_focus (user_id, subject_id, topic, reason, expires_at) values (v_uid, p_subject, p_topic, p_reason, v_ends);
  return jsonb_build_object('subject', p_subject, 'topic', p_topic, 'reason', p_reason,
    'island', public.topic_island(p_subject), 'expires_at', v_ends, 'left', 5);
end $$;

-- 4 for the current focus topic, else 1. The cheap check first: pick_question calls this for every candidate.
create or replace function public.focus_boost(p_user uuid, p_subject text, p_topic text) returns numeric
language plpgsql stable security definer set search_path = '' as $$
declare
  f public.learning_focus;
begin
  select * into f from public.learning_focus where user_id = p_user and expires_at > now() order by set_at desc, id desc limit 1;
  if not found or f.subject_id is distinct from p_subject or f.topic is distinct from p_topic then return 1; end if;
  return case when public.focus_of(p_user) is not null then 4 else 1 end;
end $$;

-- A teacher quest and a focus on the same topic: the larger boost, not the product.
create or replace function public.learning_boost(p_user uuid, p_subject text, p_topic text) returns numeric
language sql stable security definer set search_path = '' as $$
  select greatest(public.quest_boost(p_user, p_subject, p_topic), public.focus_boost(p_user, p_subject, p_topic))
$$;

-- pick_question as in 20261118120000_teacher_mode.sql, with learning_boost in place of quest_boost.
create or replace function public.pick_question(p_user uuid, p_monster text default null, p_returning boolean default null) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_level text;
  v_subjects text[];
  v_island text[];
  v_island_id text;
  v_drafts boolean;
  v_recent text[];
  v_monster text := p_monster;
  v_returning boolean := p_returning;
  v_id text;
  v_target numeric;
begin
  select level_id, subject_ids into v_level, v_subjects from public.academic_profiles where user_id = p_user;
  select allow_draft_questions into v_drafts from public.app_settings;
  select coalesce(array_agg(question_id), '{}') into v_recent
  from (select question_id from public.question_attempts where user_id = p_user order by created_at desc limit 10) r;
  if v_monster is null then
    select monster_id into v_monster from public.encounters where user_id = p_user and status = 'active';
  end if;
  if v_returning is null then
    select e.is_returning into v_returning from public.encounters e where e.user_id = p_user and e.status = 'active';
  end if;
  -- Aim for questions this player gets right about three times in four (easier for Returning and young players).
  v_target := public.pick_target(case when coalesce(v_returning, false) then 'returning' else 'normal' end,
    public.age_band_for((select birth_year from public.profiles where id = p_user)) = 'under13');
  select i.subject_ids, i.id into v_island, v_island_id from public.monsters m join public.islands i on i.id = m.island_id where m.id = v_monster;

  -- A Returning battle asks the island's due topics first (a different question than last time when there is one).
  if coalesce(v_returning, false) then
    select q.id into v_id
    from public.questions q join public.due_topics(p_user) d on d.subject_id = q.subject_id and d.topic = q.topic
    left join public.player_skill s on s.user_id = p_user and s.subject_id = q.subject_id
    left join public.question_ratings r on r.question_id = q.id
    where d.island_id = v_island_id and public.question_open_to(p_user, q.status, q.level_ids)
    order by (q.id = any (v_recent)), -ln(1 - random()) / public.difficulty_fit(public.elo_p(coalesce(s.rating, 0), coalesce(r.rating, public.base_rating(q.difficulty))), v_target)
    limit 1;
    if v_id is not null then return v_id; end if;
  end if;

  for pass in 1..5 loop
    continue when pass <= 2 and v_island is null;
    -- Weighted random choice (exponential race): smaller key wins, higher weight gives smaller keys.
    select q.id into v_id
    from public.questions q
    left join public.topic_mastery m on m.user_id = p_user and m.subject_id = q.subject_id and m.topic = q.topic
    left join public.player_skill s on s.user_id = p_user and s.subject_id = q.subject_id
    left join public.question_ratings r on r.question_id = q.id
    where (q.status = 'published' or (coalesce(v_drafts, false) and q.status in ('in_review', 'approved')))
      and (v_level is null or v_level = any (q.level_ids))
      and (pass in (2, 5) or not (q.id = any (v_recent)))
      and (pass > 2 or q.subject_id = any (v_island))
      and (pass <> 3 or q.subject_id = any (coalesce(v_subjects, '{}')))
    order by -ln(1 - random()) / (public.question_weight(m.mastery) * public.learning_boost(p_user, q.subject_id, q.topic) * public.difficulty_fit(public.elo_p(coalesce(s.rating, 0), coalesce(r.rating, public.base_rating(q.difficulty))), v_target))
    limit 1;
    exit when v_id is not null;
  end loop;

  if v_id is null then
    raise exception 'No questions are available yet' using errcode = 'P0001';
  end if;
  return v_id;
end $$;

revoke execute on function public.my_topics(), public.my_focus(), public.set_focus(text, text, text) from public, anon;
grant execute on function public.my_topics(), public.my_focus(), public.set_focus(text, text, text) to authenticated;
revoke execute on function public.topics_for(uuid), public.focus_of(uuid), public.focus_boost(uuid, text, text),
  public.learning_boost(uuid, text, text) from public, anon, authenticated;
