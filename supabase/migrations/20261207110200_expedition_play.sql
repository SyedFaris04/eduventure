-- Playing the Lost Treasure Expedition (decision #94): the current clue in the player's age group and language, digging
-- for fragments, opening the vault, the expedition on the Event Hub, and each age group's numbers in the report.
-- Clue review gates scheduling, not play: a clue sent back to review while live still plays.

-- A player's age group for clue wording: no birth year reads as under 13, as everywhere else.
create or replace function public.expedition_band(p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(public.age_band_for((select birth_year from public.profiles where id = p_user)), 'unknown'), 'under13')
$$;

-- The expedition a player sees: one live (or previewed) that they can take part in or have started; else one that ended
-- at most 7 days ago with all five fragments found and the vault still shut. Previews first, then test expeditions
-- (so test accounts play their own), then the earliest start.
create or replace function public.expedition_for(p_user uuid) returns public.events
language sql stable security definer set search_path = '' as $$
  select e.* from public.events e,
    lateral (select exists (select 1 from public.festival_previews p where p.user_id = p_user and p.festival_id = e.id) previewed,
                    (select count(*) from public.expedition_finds f where f.event_id = e.id and f.user_id = p_user) found,
                    least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) ends) s
  where e.kind = 'expedition'
    and (((public.event_status(e) = 'live' or s.previewed) and (public.event_eligible(p_user, e) or s.found > 0))
         or (e.published_at is not null and public.event_status(e) = 'ended' and now() < s.ends + interval '7 days' and s.found = 5
             and not exists (select 1 from public.event_rewards r where r.event_id = e.id and r.user_id = p_user)))
  order by s.previewed desc, e.test_only desc, e.starts_at, e.id
  limit 1
$$;

create or replace function public.my_expedition(p_lang text default 'en') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  e public.events;
  v_found int[];
  v_idx int;
  v_band text;
  v_l text;
  v_wrong int;
  v_opened boolean;
  v_ends timestamptz;
  c public.expedition_clues;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  e := public.expedition_for(v_uid);
  if e.id is null then return null; end if;
  v_found := array(select f.idx from public.expedition_finds f where f.event_id = e.id and f.user_id = v_uid order by f.idx);
  v_idx := (select min(i) from generate_series(1, 5) i where i <> all (v_found));
  v_band := public.expedition_band(v_uid);
  v_l := case when p_lang = 'ms' then 'ms' else 'en' end;
  v_wrong := coalesce((select x.wrong from public.expedition_players x where x.event_id = e.id and x.user_id = v_uid), 0);
  v_opened := exists (select 1 from public.event_rewards r where r.event_id = e.id and r.user_id = v_uid);
  v_ends := least(e.ends_at, coalesce(e.ended_early_at, e.ends_at));
  select * into c from public.expedition_clues where expedition = e.expedition and idx = v_idx;
  return jsonb_build_object(
    'id', e.id, 'name', case when v_l = 'ms' then e.name_ms else e.name_en end, 'ends_at', v_ends,
    'preview', exists (select 1 from public.festival_previews p where p.user_id = v_uid and p.festival_id = e.id),
    'found', to_jsonb(v_found), 'total', 5,
    -- Never the spot: only the island and the words.
    'clue', case when v_idx is null then null else jsonb_build_object('idx', c.idx, 'place', c.place,
              'text', c.versions -> v_band ->> v_l,
              'hint', case when v_wrong >= 3 then c.versions -> v_band ->> ('hint_' || v_l) end) end,
    'complete', v_idx is null, 'vault_opened', v_opened,
    'can_open_vault', v_idx is null and not v_opened and now() < v_ends + interval '7 days');
end $$;

-- One dig. Right within 1 tile of the current clue's spot (a 3 x 3 area); it never says how near a wrong dig was.
create or replace function public.dig(p_event text, p_place text, p_x int, p_y int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  e public.events;
  pl public.expedition_players;
  c public.expedition_clues;
  v_count int;
  v_found boolean;
  v_today date := (now() at time zone 'Asia/Kuala_Lumpur')::date;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select * into e from public.events where id = p_event and kind = 'expedition';
  if not found
     or not (public.event_status(e) = 'live' or exists (select 1 from public.festival_previews p where p.user_id = v_uid and p.festival_id = e.id))
     or not public.event_eligible(v_uid, e) then
    raise exception 'This expedition isn''t on' using errcode = 'P0001';
  end if;
  -- Lock the player's row so a double tap digs once.
  insert into public.expedition_players (event_id, user_id) values (p_event, v_uid) on conflict do nothing;
  select * into pl from public.expedition_players where event_id = p_event and user_id = v_uid for update;
  select count(*) into v_count from public.expedition_finds where event_id = p_event and user_id = v_uid;
  if v_count >= 5 then raise exception 'All fragments found' using errcode = 'P0001'; end if;
  select * into c from public.expedition_clues
    where expedition = e.expedition
      and idx = (select min(i) from generate_series(1, 5) i
                 where not exists (select 1 from public.expedition_finds f where f.event_id = p_event and f.user_id = v_uid and f.idx = i));
  if c.place is distinct from p_place then raise exception 'Not on this island' using errcode = 'P0001'; end if;
  if pl.last_dig_at > now() - interval '2 seconds' then raise exception 'Too fast' using errcode = 'P0001'; end if;

  v_found := greatest(abs(p_x - c.x), abs(p_y - c.y)) <= 1;
  update public.expedition_players
    set last_dig_at = now(), wrong = case when v_found then 0 else wrong + 1 end,
        dig_days = case when v_today = any (dig_days) then dig_days else dig_days || v_today end
    where event_id = p_event and user_id = v_uid;
  if v_found then
    insert into public.expedition_finds (event_id, user_id, idx) values (p_event, v_uid, c.idx);
    v_count := v_count + 1;
  end if;
  return jsonb_build_object('found', v_found, 'found_count', v_count, 'complete', v_count = 5);
end $$;

-- Opens the vault once, with all five fragments, during the expedition or up to 7 days after its end: the explorer's
-- hat (unless already owned) and the treasure_seeker achievement (it counts this event_rewards row). No XP or gold.
create or replace function public.open_vault(p_event text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  e public.events;
  v_count int;
  v_item text;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select * into e from public.events where id = p_event and kind = 'expedition';
  if not found then raise exception 'Not your expedition' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('expedition_vault:' || p_event || ':' || v_uid));
  select count(*) into v_count from public.expedition_finds where event_id = p_event and user_id = v_uid;
  if v_count = 0 then raise exception 'Not your expedition' using errcode = 'P0001'; end if;
  if v_count < 5 then raise exception 'Find all five fragments first' using errcode = 'P0001'; end if;
  if exists (select 1 from public.event_rewards where event_id = p_event and user_id = v_uid) then
    raise exception 'Already opened' using errcode = 'P0001';
  end if;
  if now() >= least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) + interval '7 days' then
    raise exception 'This expedition is over' using errcode = 'P0001';
  end if;
  v_item := case when exists (select 1 from public.player_items where user_id = v_uid and item_id = 'explorer_hat') then null else 'explorer_hat' end;
  insert into public.event_rewards (event_id, user_id, xp, gold, item) values (p_event, v_uid, 0, 0, v_item);
  insert into public.player_items (user_id, item_id) values (v_uid, 'explorer_hat') on conflict do nothing;
  return jsonb_build_object('item', v_item, 'achievement', 'treasure_seeker');
end $$;

------------------------------------------------------------------------------------------
-- The Event Hub: an expedition's item, and "played" meaning goal progress or a fragment found
------------------------------------------------------------------------------------------
create or replace function public.expedition_item(p_user uuid, e public.events, p_ms boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  with s as (
    select (select count(*) from public.expedition_finds f where f.event_id = e.id and f.user_id = p_user)::int found,
           exists (select 1 from public.event_rewards r where r.event_id = e.id and r.user_id = p_user) opened,
           exists (select 1 from public.festival_previews p where p.user_id = p_user and p.festival_id = e.id) preview
  )
  select jsonb_build_object(
    'id', e.id, 'kind', 'expedition',
    'name', case when p_ms then e.name_ms else e.name_en end,
    'description', case when p_ms then e.description_ms else e.description_en end,
    'starts_at', e.starts_at, 'ends_at', least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)),
    'status', case when s.preview then 'live' else public.event_status(e) end,
    'preview', s.preview, 'found', s.found, 'total', 5, 'complete', s.found = 5, 'vault_opened', s.opened)
  from s
$$;

create or replace function public.event_item(p_user uuid, e public.events, p_ms boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when e.kind = 'expedition' then public.expedition_item(p_user, e, p_ms) else public.event_for_player(p_user, e, p_ms) end
$$;

create or replace function public.event_played(p_user uuid, e public.events) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.event_contributions c where c.event_id = e.id and c.user_id = p_user)
      or exists (select 1 from public.expedition_finds f where f.event_id = e.id and f.user_id = p_user)
$$;

------------------------------------------------------------------------------------------
-- my_events (from 20261207100400_event_fixes.sql): expeditions join the lists
------------------------------------------------------------------------------------------
create or replace function public.my_events(p_lang text default 'en') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_ms boolean;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_ms := p_lang = 'ms';
  return jsonb_build_object(
    'live', coalesce((select jsonb_agg(x.j order by x.starts_at) from (
        select public.event_item(v_uid, e, v_ms) j, e.starts_at from public.events e
        where (public.event_eligible(v_uid, e) or public.event_played(v_uid, e))
          and (public.event_status(e) = 'live' or exists (select 1 from public.festival_previews p where p.user_id = v_uid and p.festival_id = e.id))
        union all
        select jsonb_build_object('id', e.id, 'kind', 'festival', 'festival_kind', e.festival_kind, 'starts_at', e.starts_at, 'ends_at', e.ends_at,
                 'status', 'live', 'preview', exists (select 1 from public.festival_previews p where p.user_id = v_uid and p.festival_id = e.id)),
               e.starts_at
        from public.active_festivals(v_uid) a join public.events e on e.id = a.id) x), '[]'::jsonb),
    'upcoming', coalesce((select jsonb_agg(x.j order by x.starts_at) from (
        select case when e.kind = 'festival'
                 then jsonb_build_object('id', e.id, 'kind', 'festival', 'festival_kind', e.festival_kind, 'starts_at', e.starts_at,
                        'ends_at', e.ends_at, 'status', 'upcoming', 'preview', false)
                 else public.event_item(v_uid, e, v_ms) end j, e.starts_at
        from public.events e
        where public.event_status(e) = 'upcoming'
          and not exists (select 1 from public.festival_previews p where p.user_id = v_uid and p.festival_id = e.id)
          and (e.kind = 'festival' or public.event_eligible(v_uid, e))
        order by e.starts_at limit 3) x), '[]'::jsonb),
    'past', coalesce((select jsonb_agg(x.j order by x.ended desc) from (
        select public.event_item(v_uid, e, v_ms) j, least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) ended
        from public.events e
        where e.kind in ('challenge', 'expedition') and public.event_status(e) = 'ended'
          and not exists (select 1 from public.festival_previews p where p.user_id = v_uid and p.festival_id = e.id)
          and public.event_played(v_uid, e)
        order by 2 desc limit 10) x), '[]'::jsonb));
end $$;

------------------------------------------------------------------------------------------
-- admin_event_report (from 20261207100100_event_admin.sql): an expedition's age-group numbers
------------------------------------------------------------------------------------------
create or replace function public.admin_event_report(p_id text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  e public.events;
  v_goals int;
begin
  if auth.uid() is null or not public.has_role(array['admin']) then raise exception 'Admins only' using errcode = '42501'; end if;
  select * into e from public.events where id = p_id;
  if not found then raise exception 'No such event' using errcode = 'P0002'; end if;
  -- An expedition: each age group's players who started (1 fragment or more), finished (opened the vault) and came
  -- back (dug on 2 or more days).
  if e.kind = 'expedition' then
    return (
      with who as (
        select u.id, coalesce(nullif(public.age_band_for(p.birth_year), 'unknown'), 'under13') band
        from auth.users u left join public.profiles p on p.id = u.id
        where e.test_only or coalesce(u.raw_user_meta_data ->> 'test', '') <> 'true'
      )
      select jsonb_build_object(
        'players', (select count(distinct f.user_id) from public.expedition_finds f where f.event_id = p_id and f.user_id in (select id from who)),
        'bands', (select jsonb_agg(jsonb_build_object('band', b,
            'started', (select count(distinct f.user_id) from public.expedition_finds f join who w on w.id = f.user_id
                        where f.event_id = p_id and w.band = b),
            'finished', (select count(*) from public.event_rewards r join who w on w.id = r.user_id where r.event_id = p_id and w.band = b),
            'returned', (select count(*) from public.expedition_players x join who w on w.id = x.user_id
                         where x.event_id = p_id and w.band = b and cardinality(x.dig_days) >= 2)) order by o)
          from unnest(array['under13', 'teen', 'adult']) with ordinality t (b, o)),
        'history', coalesce((select jsonb_agg(jsonb_build_object('action', a.action, 'at', a.created_at, 'by', a.actor_id, 'data', a.data)
            order by a.created_at desc, a.id desc)
          from public.audit_logs a where a.target = 'event:' || p_id), '[]'::jsonb)));
  end if;
  select count(*) into v_goals from public.event_objectives where event_id = p_id;
  return (
    with who as (
      select u.id from auth.users u where e.test_only or coalesce(u.raw_user_meta_data ->> 'test', '') <> 'true'
    ), reached as (
      select c.user_id, o.idx
      from public.event_contributions c join public.event_objectives o on o.event_id = c.event_id and o.idx = c.idx
      where c.event_id = p_id and c.user_id in (select id from who)
      group by c.user_id, o.idx, o.target having count(*) >= o.target
    )
    select jsonb_build_object(
      'players', (select count(distinct c.user_id) from public.event_contributions c where c.event_id = p_id and c.user_id in (select id from who)),
      'completed', (select count(*) from (select user_id from reached group by user_id having count(*) = v_goals) x),
      'claimed', (select count(*) from public.event_rewards r where r.event_id = p_id and r.user_id in (select id from who)),
      'objectives', coalesce((select jsonb_agg(jsonb_build_object('idx', o.idx, 'kind', o.kind, 'target', o.target,
          'reached', (select count(*) from reached r where r.idx = o.idx)) order by o.idx)
        from public.event_objectives o where o.event_id = p_id), '[]'::jsonb),
      'history', coalesce((select jsonb_agg(jsonb_build_object('action', a.action, 'at', a.created_at, 'by', a.actor_id, 'data', a.data)
          order by a.created_at desc, a.id desc)
        from public.audit_logs a where a.target = 'event:' || p_id), '[]'::jsonb)));
end $$;

revoke execute on function public.expedition_band(uuid), public.expedition_for(uuid), public.expedition_item(uuid, public.events, boolean),
  public.event_item(uuid, public.events, boolean), public.event_played(uuid, public.events) from public, anon, authenticated;
revoke execute on function public.my_expedition(text), public.dig(text, text, int, int), public.open_vault(text) from public, anon;
grant execute on function public.my_expedition(text), public.dig(text, text, int, int), public.open_vault(text) to authenticated;
