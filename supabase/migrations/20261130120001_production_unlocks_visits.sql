-- Production buildings (decision #76), part 2: they join the level-up list of unlocks, and a visitor to an island sees
-- its owner's buildings (levels only; nothing to collect).

alter table public.level_unlocks drop constraint level_unlocks_kind_check;
alter table public.level_unlocks add constraint level_unlocks_kind_check
  check (kind in ('helper', 'boss', 'shop_tier', 'boat', 'title', 'pet', 'island_item', 'building'));
insert into public.level_unlocks (level, kind, key) select unlock_level, 'building', id from public.production_buildings;

create or replace function public.visit_island(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_owner uuid := public.island_visit_owner(p_code);
begin
  return jsonb_build_object(
    'name', (select name from public.characters where user_id = v_owner),
    'items', coalesce((select jsonb_agg(public.island_item_json(i) order by i.id) from public.island_items i where i.user_id = v_owner), '[]'::jsonb),
    'buildings', coalesce((select jsonb_agg(jsonb_build_object('id', b.building, 'level', b.level) order by b.building)
                           from public.player_buildings b where b.user_id = v_owner), '[]'::jsonb));
end $$;

-- The next step also says what it makes and holds, so the panel can show what an upgrade gives.
create or replace function public.my_buildings() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', b.id, 'resource', b.resource, 'unlock_level', b.unlock_level,
    'level', coalesce(p.level, 0),
    'per_hour', coalesce(l.per_hour, 0), 'capacity', coalesce(l.capacity, 0),
    'stored', case when p.level is null then 0
                   else public.production_pending(l.per_hour, l.capacity, extract(epoch from now() - p.collected_at)) end,
    'next', case when n.level is null then null
                 else jsonb_build_object('level', n.level, 'gold', n.cost_gold, 'wood', n.cost_wood, 'stone', n.cost_stone,
                                         'per_hour', n.per_hour, 'capacity', n.capacity) end
  ) order by b.sort), '[]'::jsonb)
  from public.production_buildings b
  left join public.player_buildings p on p.building = b.id and p.user_id = auth.uid()
  left join public.production_levels l on l.building = b.id and l.level = p.level
  left join public.production_levels n on n.building = b.id and n.level = coalesce(p.level, 0) + 1
$$;
