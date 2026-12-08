-- dig (from 20261207110200_expedition_play.sql): the 2-second limit is checked before the island, so the second tap
-- of a double tap reads "Too fast" rather than "Not on this island" (the first tap has already moved the player on to
-- the next clue's island).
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
  if pl.last_dig_at > now() - interval '2 seconds' then raise exception 'Too fast' using errcode = 'P0001'; end if;
  if c.place is distinct from p_place then raise exception 'Not on this island' using errcode = 'P0001'; end if;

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
