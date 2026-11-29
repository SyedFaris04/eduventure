-- Boss rewards and phases (decision #64).
-- 1. Each boss's trophy for My island: free to place, but only after beating that boss, and once.
-- 2. Round 3 of a boss is a special challenge: matching, ordering and multi-select questions come first.

alter table public.island_catalog drop constraint island_catalog_category_check;
alter table public.island_catalog add constraint island_catalog_category_check
  check (category in ('house', 'garden', 'trees', 'paths', 'lights', 'furniture', 'malaysian', 'water', 'trophies'));
alter table public.island_catalog add column boss text
  check (boss in ('guardian', 'raja_rafflesia', 'abacus_titan', 'glitch_golem', 'lexicon_dragon'));

create or replace function public.place_island_item(p_item text, p_x int, p_y int, p_rot int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public.island_begin(p_rot);
  v_c public.island_catalog;
  v_level int;
  v_row public.island_items;
  v_m record;
begin
  select * into v_c from public.island_catalog where id = p_item;
  if not found then raise exception 'No such item' using errcode = '22023'; end if;
  v_level := coalesce(public.unlock_level('island_item', p_item), 1);
  if public.player_level(v_uid) < v_level then raise exception 'Unlocks at level %', v_level using errcode = 'P0001'; end if;
  if (select count(*) from public.island_items where user_id = v_uid) >= 400 then raise exception 'Too many items' using errcode = 'P0001'; end if;
  -- A boss trophy is free, but only after beating that boss, and each stands once (decision #64).
  if v_c.boss is not null then
    if not exists (select 1 from public.boss_runs where user_id = v_uid and boss_id = v_c.boss and status = 'won') then
      raise exception 'Beat the boss first' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.island_items where user_id = v_uid and item = p_item) then
      raise exception 'You have already placed this trophy' using errcode = 'P0001';
    end if;
  end if;
  if not public.island_fits(v_uid, p_item, p_x, p_y, p_rot, null) then raise exception 'Doesn''t fit there' using errcode = 'P0001'; end if;
  for v_m in select key as material, (value #>> '{}')::int as amount from jsonb_each(v_c.cost) loop
    if coalesce((select amount from public.player_materials where user_id = v_uid and material = v_m.material), 0) < v_m.amount then
      raise exception 'Not enough materials' using errcode = 'P0001';
    end if;
  end loop;
  update public.player_materials p set amount = p.amount - (v_c.cost ->> p.material)::int
  where p.user_id = v_uid and v_c.cost ? p.material;
  insert into public.island_items (user_id, item, x, y, rot, paid) values (v_uid, p_item, p_x, p_y, p_rot, v_c.cost) returning * into v_row;
  return jsonb_build_object('item', public.island_item_json(v_row), 'materials', public.materials_of(v_uid));
end $$;


create or replace function public.pick_boss_question(p_user uuid, p_round int, p_boss text default null) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_level text;
  v_drafts boolean;
  v_recent text[];
  v_boss text := p_boss;
  v_subjects text[];
  v_id text;
begin
  if v_boss is null then
    select boss_id into v_boss from public.boss_runs where user_id = p_user and status = 'active';
  end if;
  v_boss := coalesce(v_boss, 'guardian');
  if v_boss = 'guardian' then
    v_subjects := public.boss_round_subjects(p_round);
  else
    select subject_ids into v_subjects from public.islands where id = public.boss_island(v_boss);
  end if;

  select level_id into v_level from public.academic_profiles where user_id = p_user;
  select allow_draft_questions into v_drafts from public.app_settings;
  select coalesce(array_agg(question_id), '{}') into v_recent
  from (select question_id from public.question_attempts where user_id = p_user order by created_at desc limit 10) r;

  for pass in 0..4 loop
    continue when pass = 0 and (v_boss = 'guardian' or p_round > 3);
    select q.id into v_id
    from public.questions q
    left join public.player_skill s on s.user_id = p_user and s.subject_id = q.subject_id
    left join public.question_ratings r on r.question_id = q.id
    where (q.status = 'published' or (coalesce(v_drafts, false) and q.status in ('in_review', 'approved')))
      and (v_level is null or v_level = any (q.level_ids))
      and (pass in (2, 4) or not (q.id = any (v_recent)))
      and (pass <> 0 or (q.subject_id = any (v_subjects) and q.difficulty >= p_round))
      and (pass >= 3 or v_subjects is null or q.subject_id = any (v_subjects) or q.subject_id = 'general_knowledge')
    order by (case when v_subjects is not null and q.subject_id = any (v_subjects) then 0 else 1 end),
      -- Round 3 is the special challenge: richer formats first, when the subject has them (decision #64).
      (case when p_round = 3 and q.type in ('matching', 'ordering', 'multi_select') then 0 else 1 end),
      -ln(1 - random()) / public.difficulty_fit(public.elo_p(coalesce(s.rating, 0), coalesce(r.rating, public.base_rating(q.difficulty))), public.pick_target('boss', false))
    limit 1;
    exit when v_id is not null;
  end loop;
  if v_id is null then raise exception 'No questions are available yet' using errcode = 'P0001'; end if;
  return v_id;
end $$;

