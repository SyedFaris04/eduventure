-- Phase 2 review fix: pick_question looked up the focus topic once per candidate question (focus_boost), walking the
-- player's whole focus history each time, so every pick slowed as the history grew (tests/sql/focus-ok.sql). Now the
-- focus is read once per pick, and focus_of reads only the newest row. focus_boost and learning_boost go.

create or replace function public.focus_of(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  f public.learning_focus;
  v_left int;
begin
  -- The newest row only (the index's first entry): a newer focus always ends no earlier than an older one.
  select * into f from public.learning_focus where user_id = p_user order by set_at desc, id desc limit 1;
  if not found or f.expires_at <= now() then return null; end if;
  select 5 - count(*) into v_left
  from public.question_attempts a join public.questions q on q.id = a.question_id
  where a.user_id = p_user and a.created_at >= f.set_at and q.subject_id = f.subject_id and q.topic = f.topic;
  if v_left <= 0 or not public.topics_for(p_user) @> jsonb_build_array(jsonb_build_object('subject', f.subject_id, 'topic', f.topic)) then
    return null;
  end if;
  return jsonb_build_object('subject', f.subject_id, 'topic', f.topic, 'reason', f.reason,
    'island', public.topic_island(f.subject_id), 'expires_at', f.expires_at, 'left', v_left);
end $$;

-- pick_question as in 20261205120000_learning_focus.sql, with the focus read once: the larger of a teacher quest's
-- boost and the focus boost (4), never the product.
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
  v_focus jsonb := public.focus_of(p_user); -- looked up once per pick, not per candidate question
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
    order by -ln(1 - random()) / (public.question_weight(m.mastery) * greatest(public.quest_boost(p_user, q.subject_id, q.topic), case when q.subject_id = v_focus ->> 'subject' and q.topic = v_focus ->> 'topic' then 4 else 1 end) * public.difficulty_fit(public.elo_p(coalesce(s.rating, 0), coalesce(r.rating, public.base_rating(q.difficulty))), v_target))
    limit 1;
    exit when v_id is not null;
  end loop;

  if v_id is null then
    raise exception 'No questions are available yet' using errcode = 'P0001';
  end if;
  return v_id;
end $$;

drop function public.learning_boost(uuid, text, text);
drop function public.focus_boost(uuid, text, text);
