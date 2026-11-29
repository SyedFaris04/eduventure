-- Story quests: chapter one of "The Lost Knowledge" in Greenhaven (decision #60).
-- Quests are steps in order. story_sync() is the only way forward: it checks each step against what really happened
-- (battles won, bosses beaten, materials handed over) since the step began, and pays a quest's reward once.
-- Talking and sailing can't be checked by the server, so no quest is made of those alone.

create table public.story_quests (
  id text primary key check (id ~ '^[a-z0-9_]{1,32}$'),
  chapter text not null,
  sort int not null unique,
  giver text not null,
  xp int not null default 0 check (xp >= 0),
  gold int not null default 0 check (gold >= 0),
  item text references public.shop_items (id),
  title text
);

create table public.story_steps (
  quest_id text not null references public.story_quests (id) on delete cascade,
  step int not null check (step >= 1),
  kind text not null check (kind in ('talk', 'win', 'boss', 'deliver', 'sail')),
  target text not null,
  amount int not null default 1 check (amount >= 1),
  primary key (quest_id, step)
);

create table public.story_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  quest_id text not null references public.story_quests (id),
  step int not null default 1 check (step >= 1),
  step_started_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (user_id, quest_id)
);

revoke all on public.story_quests, public.story_steps, public.story_progress from anon, authenticated;
grant select on public.story_quests, public.story_steps, public.story_progress to authenticated;
alter table public.story_quests enable row level security;
alter table public.story_steps enable row level security;
alter table public.story_progress enable row level security;
create policy "game content" on public.story_quests for select to authenticated using (true);
create policy "game content" on public.story_steps for select to authenticated using (true);
create policy "own rows" on public.story_progress for select to authenticated using (user_id = (select auth.uid()));

-- Each island's own monsters (src/game/maps/*: the monsters line of each map).
create or replace function public.story_monsters(p_place text) returns text[]
language sql immutable set search_path = '' as $$
  select case p_place
    when 'greenhaven' then array['sproutling', 'pebblewing', 'dinobud']
    when 'science_island' then array['hornbill', 'tapir', 'pangolin']
    when 'mathematics_mountains' then array['cubelet', 'hexowl', 'pisnake']
    when 'technology_city' then array['bugsy', 'bytebot', 'loopy']
    when 'language_kingdom' then array['wordworm', 'alphabat', 'commaleon']
    else array[]::text[] end
$$;

-- Chapter one. Keep in step with src/features/story/chapters.ts (a unit test checks the copy).
insert into public.story_quests (id, chapter, sort, giver, xp, gold, item, title) values
  ('gh_arrival', 'greenhaven', 1, 'elder', 30, 20, 'leaf_crown', null),
  ('gh_supplies', 'greenhaven', 2, 'shopkeeper', 40, 30, null, null),
  ('gh_corruption', 'greenhaven', 3, 'elder', 60, 40, null, null),
  ('gh_crystal', 'greenhaven', 4, 'elder', 100, 80, null, 'knowledge_guardian'),
  ('gh_voyage', 'greenhaven', 5, 'boatman', 0, 30, null, null);

insert into public.story_steps (quest_id, step, kind, target, amount) values
  ('gh_arrival', 1, 'talk', 'elder', 1),
  ('gh_arrival', 2, 'win', 'greenhaven', 1),
  ('gh_arrival', 3, 'talk', 'elder', 1),
  ('gh_supplies', 1, 'talk', 'shopkeeper', 1),
  ('gh_supplies', 2, 'deliver', 'wood', 3),
  ('gh_supplies', 3, 'deliver', 'herbs', 2),
  ('gh_corruption', 1, 'talk', 'elder', 1),
  ('gh_corruption', 2, 'win', 'greenhaven', 3),
  ('gh_corruption', 3, 'talk', 'elder', 1),
  ('gh_crystal', 1, 'talk', 'elder', 1),
  ('gh_crystal', 2, 'boss', 'guardian', 1),
  ('gh_crystal', 3, 'talk', 'elder', 1),
  ('gh_voyage', 1, 'talk', 'boatman', 1),
  ('gh_voyage', 2, 'sail', 'science_island', 1);

/**
 * Moves the player's story on as far as what really happened allows, then returns where it stands.
 * p_event / p_target: what the player just did that the server can't see ('talk' to an NPC, 'sail' to a place) or
 * asks for ('deliver' the current step's materials; target '*' means whatever the step needs). An event is used once.
 */
create or replace function public.story_sync(p_event text default null, p_target text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_q public.story_quests;
  v_p public.story_progress;
  v_s public.story_steps;
  v_count int;
  v_reward jsonb;
  v_old int;
  v_level int;
  v_xp bigint;
  v_gold bigint;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('story:' || v_uid::text));

  for i in 1..30 loop
    select q.* into v_q from public.story_quests q
    where not exists (select 1 from public.story_progress p where p.user_id = v_uid and p.quest_id = q.id and p.completed_at is not null)
    order by q.sort limit 1;
    exit when not found;
    insert into public.story_progress (user_id, quest_id) values (v_uid, v_q.id) on conflict do nothing;
    select * into v_p from public.story_progress where user_id = v_uid and quest_id = v_q.id;
    select * into v_s from public.story_steps where quest_id = v_q.id and step = v_p.step;
    exit when not found; -- a quest with no steps left can't move on (never happens with the rows above)

    v_count := case v_s.kind
      when 'win' then (select count(*) from public.encounters e where e.user_id = v_uid and e.status = 'won'
                         and e.ended_at >= v_p.step_started_at and e.monster_id = any (public.story_monsters(v_s.target)))
      when 'boss' then (select count(*) from public.boss_runs b where b.user_id = v_uid and b.status = 'won'
                          and b.boss_id = v_s.target and b.ended_at >= v_p.step_started_at)
      when 'deliver' then case when p_event = 'deliver' and p_target in (v_s.target, '*')
                                 and coalesce((select amount from public.player_materials where user_id = v_uid and material = v_s.target), 0) >= v_s.amount
                               then v_s.amount else 0 end
      else case when p_event = v_s.kind and p_target = v_s.target then 1 else 0 end
    end;
    exit when v_count < v_s.amount;

    if v_s.kind = 'deliver' then
      perform public.spend_materials(v_uid, jsonb_build_object(v_s.target, v_s.amount));
    else
      if v_s.kind in ('talk', 'sail') then p_event := null; end if; -- one conversation finishes one step
    end if;

    if exists (select 1 from public.story_steps where quest_id = v_q.id and step = v_p.step + 1) then
      update public.story_progress set step = step + 1, step_started_at = clock_timestamp() where user_id = v_uid and quest_id = v_q.id;
    else
      update public.story_progress set completed_at = clock_timestamp() where user_id = v_uid and quest_id = v_q.id;
      select level into v_old from public.player_xp where user_id = v_uid;
      update public.player_xp set xp = xp + v_q.xp, level = public.level_for_xp(xp + v_q.xp)
        where user_id = v_uid returning xp, level into v_xp, v_level;
      update public.player_wallets set gold = gold + v_q.gold where user_id = v_uid returning gold into v_gold;
      if v_q.item is not null then
        insert into public.player_items (user_id, item_id) values (v_uid, v_q.item) on conflict do nothing;
      end if;
      if v_q.title is not null then
        insert into public.player_titles (user_id, title_key) values (v_uid, v_q.title) on conflict (user_id) do nothing;
      end if;
      v_reward := jsonb_build_object('quest', v_q.id, 'xp', v_q.xp, 'gold', v_q.gold, 'item', v_q.item, 'title', v_q.title,
        'leveled_up', coalesce(v_level > v_old, false), 'totals', jsonb_build_object('xp', v_xp, 'level', v_level, 'gold', v_gold));
    end if;
  end loop;

  return jsonb_strip_nulls(jsonb_build_object(
    'quest', (
      select jsonb_build_object('id', q.id, 'chapter', q.chapter, 'giver', q.giver, 'step', p.step,
        'steps', (select jsonb_agg(jsonb_build_object('kind', s.kind, 'target', s.target, 'amount', s.amount) order by s.step)
                  from public.story_steps s where s.quest_id = q.id),
        'progress', coalesce((
          select case s.kind
            when 'win' then (select count(*) from public.encounters e where e.user_id = v_uid and e.status = 'won'
                               and e.ended_at >= p.step_started_at and e.monster_id = any (public.story_monsters(s.target)))
            when 'boss' then (select count(*) from public.boss_runs b where b.user_id = v_uid and b.status = 'won'
                                and b.boss_id = s.target and b.ended_at >= p.step_started_at)
            when 'deliver' then least(s.amount, coalesce((select amount from public.player_materials where user_id = v_uid and material = s.target), 0))
            else 0 end
          from public.story_steps s where s.quest_id = q.id and s.step = p.step), 0))
      from public.story_quests q join public.story_progress p on p.quest_id = q.id and p.user_id = v_uid
      where p.completed_at is null order by q.sort limit 1),
    'done', coalesce((select jsonb_agg(q.id order by q.sort) from public.story_quests q join public.story_progress p
                      on p.quest_id = q.id and p.user_id = v_uid where p.completed_at is not null), '[]'::jsonb),
    'reward', v_reward));
end $$;

-- A title earned in the story can be worn like one reached by level.
create or replace function public.set_title(p_key text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if p_key is null then
    delete from public.player_titles where user_id = v_uid;
    return;
  end if;
  if not public.unlocked(public.player_level(v_uid), 'title', p_key)
     and not exists (select 1 from public.story_quests q join public.story_progress p on p.quest_id = q.id
                     where p.user_id = v_uid and p.completed_at is not null and q.title = p_key) then
    raise exception 'Reach level % to use this title', coalesce(public.unlock_level('title', p_key)::text, '?') using errcode = 'P0001';
  end if;
  insert into public.player_titles (user_id, title_key) values (v_uid, p_key)
  on conflict (user_id) do update set title_key = excluded.title_key, updated_at = now();
end $$;

revoke execute on function public.story_sync(text, text), public.story_monsters(text) from public, anon;
revoke execute on function public.story_monsters(text) from authenticated;
grant execute on function public.story_sync(text, text) to authenticated;
