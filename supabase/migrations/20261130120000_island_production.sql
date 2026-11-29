-- Production buildings on My island (decision #76): a lumber camp, a stone quarry, a herb garden and a gold mine, one
-- plot in each sand corner. Bought with gold, upgraded level by level (gold and materials), each makes its resource
-- every hour up to its storage, then stops until collected, so there is no reason to check in often. Everything is
-- worked out here; the client only shows it. Keep the numbers in step with src/features/production/buildings.ts
-- (a unit test checks).

create table public.production_buildings (
  id text primary key,
  resource text not null check (resource in ('gold', 'wood', 'stone', 'herbs')),
  unlock_level int not null check (unlock_level >= 1),
  sort int not null
);
create table public.production_levels (
  building text not null references public.production_buildings (id),
  level int not null check (level between 1 and 5),
  per_hour int not null check (per_hour > 0),
  capacity int not null check (capacity > 0),
  -- What reaching this level costs: buying the building (level 1) or upgrading to it.
  cost_gold int not null check (cost_gold >= 0),
  cost_wood int not null default 0 check (cost_wood >= 0),
  cost_stone int not null default 0 check (cost_stone >= 0),
  primary key (building, level)
);
create table public.player_buildings (
  user_id uuid not null references auth.users (id) on delete cascade,
  building text not null references public.production_buildings (id),
  level int not null default 1 check (level between 1 and 5),
  -- Production counts from here. Collecting moves it on by exactly what was paid, so no part-made unit is lost.
  collected_at timestamptz not null default now(),
  primary key (user_id, building)
);

revoke all on public.production_buildings, public.production_levels, public.player_buildings from anon, authenticated;
grant select on public.production_buildings, public.production_levels, public.player_buildings to authenticated;
alter table public.production_buildings enable row level security;
alter table public.production_levels enable row level security;
alter table public.player_buildings enable row level security;
create policy "catalogue" on public.production_buildings for select to authenticated using (true);
create policy "catalogue" on public.production_levels for select to authenticated using (true);
create policy "own rows" on public.player_buildings for select to authenticated using (user_id = (select auth.uid()));

insert into public.production_buildings (id, resource, unlock_level, sort) values
  ('lumber_camp', 'wood', 2, 1),
  ('stone_quarry', 'stone', 3, 2),
  ('herb_garden', 'herbs', 4, 3),
  ('gold_mine', 'gold', 5, 4);

-- (building, level, per_hour, capacity, cost_gold, cost_wood, cost_stone)
insert into public.production_levels (building, level, per_hour, capacity, cost_gold, cost_wood, cost_stone) values
  ('lumber_camp', 1, 6, 40, 150, 0, 0),
  ('lumber_camp', 2, 8, 60, 200, 0, 20),
  ('lumber_camp', 3, 10, 90, 350, 0, 40),
  ('lumber_camp', 4, 12, 120, 500, 0, 60),
  ('lumber_camp', 5, 15, 160, 700, 0, 90),
  ('stone_quarry', 1, 5, 40, 200, 0, 0),
  ('stone_quarry', 2, 7, 60, 250, 20, 0),
  ('stone_quarry', 3, 9, 90, 400, 40, 0),
  ('stone_quarry', 4, 11, 120, 550, 60, 0),
  ('stone_quarry', 5, 14, 160, 750, 90, 0),
  ('herb_garden', 1, 4, 30, 200, 0, 0),
  ('herb_garden', 2, 6, 45, 250, 20, 10),
  ('herb_garden', 3, 8, 70, 400, 30, 20),
  ('herb_garden', 4, 10, 100, 550, 40, 30),
  ('herb_garden', 5, 12, 140, 750, 60, 45),
  ('gold_mine', 1, 4, 40, 400, 0, 0),
  ('gold_mine', 2, 6, 60, 300, 20, 20),
  ('gold_mine', 3, 8, 90, 600, 40, 40),
  ('gold_mine', 4, 10, 120, 900, 60, 60),
  ('gold_mine', 5, 12, 160, 1300, 90, 90);

/** Whole units made in `p_seconds`, at most the storage. Pure, and the client shows the same sum. */
create or replace function public.production_pending(p_per_hour int, p_capacity int, p_seconds numeric) returns int
language sql immutable set search_path = '' as $$
  select least(p_capacity, floor(greatest(p_seconds, 0) * p_per_hour / 3600))::int
$$;

/** Every building with this player's level (0 = not built), what it makes, what is waiting, and the next step's cost. */
create or replace function public.my_buildings() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', b.id, 'resource', b.resource, 'unlock_level', b.unlock_level,
    'level', coalesce(p.level, 0),
    'per_hour', coalesce(l.per_hour, 0), 'capacity', coalesce(l.capacity, 0),
    'stored', case when p.level is null then 0
                   else public.production_pending(l.per_hour, l.capacity, extract(epoch from now() - p.collected_at)) end,
    'next', case when n.level is null then null
                 else jsonb_build_object('level', n.level, 'gold', n.cost_gold, 'wood', n.cost_wood, 'stone', n.cost_stone) end
  ) order by b.sort), '[]'::jsonb)
  from public.production_buildings b
  left join public.player_buildings p on p.building = b.id and p.user_id = auth.uid()
  left join public.production_levels l on l.building = b.id and l.level = p.level
  left join public.production_levels n on n.building = b.id and n.level = coalesce(p.level, 0) + 1
$$;

/** Pays a level's cost (gold, wood, stone) or raises 'Not enough …'. Internal. */
create or replace function public.pay_building_cost(p_uid uuid, p_gold int, p_wood int, p_stone int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.player_wallets set gold = gold - p_gold where user_id = p_uid and gold >= p_gold;
  if not found then raise exception 'Not enough gold' using errcode = 'P0001'; end if;
  if p_wood > 0 then
    update public.player_materials set amount = amount - p_wood where user_id = p_uid and material = 'wood' and amount >= p_wood;
    if not found then raise exception 'Not enough wood' using errcode = 'P0001'; end if;
  end if;
  if p_stone > 0 then
    update public.player_materials set amount = amount - p_stone where user_id = p_uid and material = 'stone' and amount >= p_stone;
    if not found then raise exception 'Not enough stone' using errcode = 'P0001'; end if;
  end if;
end $$;

/** Collects what a building has made (if anything) into the wallet or the materials. Internal; returns the amount. */
create or replace function public.take_building_output(p_uid uuid, p_building text) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_res text;
  v_rate int;
  v_cap int;
  v_at timestamptz;
  v_amount int;
begin
  select b.resource, l.per_hour, l.capacity, p.collected_at into v_res, v_rate, v_cap, v_at
  from public.player_buildings p
  join public.production_buildings b on b.id = p.building
  join public.production_levels l on l.building = p.building and l.level = p.level
  where p.user_id = p_uid and p.building = p_building
  for update of p;
  if not found then raise exception 'Not built' using errcode = 'P0002'; end if;
  v_amount := public.production_pending(v_rate, v_cap, extract(epoch from now() - v_at));
  if v_amount = 0 then return 0; end if;
  -- Full storage starts again from now; otherwise the clock moves on by exactly what was paid.
  update public.player_buildings
    set collected_at = case when v_amount >= v_cap then now() else v_at + make_interval(secs => v_amount * 3600.0 / v_rate) end
    where user_id = p_uid and building = p_building;
  if v_res = 'gold' then
    update public.player_wallets set gold = gold + v_amount where user_id = p_uid;
  else
    insert into public.player_materials (user_id, material, amount) values (p_uid, v_res, v_amount)
      on conflict (user_id, material) do update set amount = public.player_materials.amount + excluded.amount;
  end if;
  return v_amount;
end $$;

create or replace function public.buy_building(p_building text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_unlock int;
  v_cost public.production_levels;
  v_gold bigint;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select unlock_level into v_unlock from public.production_buildings where id = p_building;
  if not found then raise exception 'No such building' using errcode = 'P0002'; end if;
  if coalesce((select level from public.player_xp where user_id = v_uid), 1) < v_unlock then
    raise exception 'Opens at level %', v_unlock using errcode = 'P0001';
  end if;
  if exists (select 1 from public.player_buildings where user_id = v_uid and building = p_building) then
    raise exception 'Already built' using errcode = 'P0001';
  end if;
  select * into v_cost from public.production_levels where building = p_building and level = 1;
  perform public.pay_building_cost(v_uid, v_cost.cost_gold, v_cost.cost_wood, v_cost.cost_stone);
  insert into public.player_buildings (user_id, building) values (v_uid, p_building);
  select gold into v_gold from public.player_wallets where user_id = v_uid;
  return jsonb_build_object('level', 1, 'gold', v_gold);
end $$;

create or replace function public.upgrade_building(p_building text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_level int;
  v_cost public.production_levels;
  v_collected int;
  v_gold bigint;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select level into v_level from public.player_buildings where user_id = v_uid and building = p_building for update;
  if not found then raise exception 'Not built' using errcode = 'P0002'; end if;
  select * into v_cost from public.production_levels where building = p_building and level = v_level + 1;
  if not found then raise exception 'Already at the top level' using errcode = 'P0001'; end if;
  -- What it has made so far is collected first, at the old rate, so upgrading never loses any.
  v_collected := public.take_building_output(v_uid, p_building);
  perform public.pay_building_cost(v_uid, v_cost.cost_gold, v_cost.cost_wood, v_cost.cost_stone);
  update public.player_buildings set level = v_level + 1, collected_at = now() where user_id = v_uid and building = p_building;
  select gold into v_gold from public.player_wallets where user_id = v_uid;
  return jsonb_build_object('level', v_level + 1, 'collected', v_collected, 'gold', v_gold);
end $$;

create or replace function public.collect_building(p_building text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_amount int;
  v_gold bigint;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_amount := public.take_building_output(v_uid, p_building);
  if v_amount = 0 then raise exception 'Nothing to collect yet' using errcode = 'P0001'; end if;
  select gold into v_gold from public.player_wallets where user_id = v_uid;
  return jsonb_build_object('amount', v_amount, 'resource', (select resource from public.production_buildings where id = p_building), 'gold', v_gold);
end $$;

revoke execute on function public.pay_building_cost(uuid, int, int, int), public.take_building_output(uuid, text) from public, anon, authenticated;
revoke execute on function public.my_buildings(), public.buy_building(text), public.upgrade_building(text), public.collect_building(text),
  public.production_pending(int, int, numeric) from public, anon;
grant execute on function public.my_buildings(), public.buy_building(text), public.upgrade_building(text), public.collect_building(text),
  public.production_pending(int, int, numeric) to authenticated;
