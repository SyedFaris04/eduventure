-- Team boss fights: the party's safety rules also hold inside a running fight (decision #95, review fix).
-- A block between two fighters hides each from the other in the fighters list and the feed, and a fighter on either
-- side of a block, or who no longer passes the friend rules (hidden by a parent, banned), can't send emotes.
-- Re-creates coop_view and coop_emote from 20261208100200_coop.sql with those checks added.

create or replace function public.coop_view(p_fight uuid, p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'fight_id', f.id, 'boss_id', f.boss_id, 'status', f.status,
    'forming_until', f.created_at + interval '30 seconds',
    'nobody_joined', f.status = 'cancelled' and f.ended_at >= f.created_at + interval '30 seconds'
      and not exists (select 1 from public.boss_runs r where r.coop_fight = f.id),
    'round', f.round, 'rounds', 4, 'need', f.need, 'progress', f.progress,
    'fighters', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'public_id', p.public_id,
        'name', case when c.name is not null and public.name_ok(c.name) then c.name end,
        'appearance', c.appearance,
        'hearts', r.hearts, 'right', r.right_count,
        'status', case when r.status = 'out' or exists (select 1 from public.coop_events e where e.fight_id = f.id and e.user_id = r.user_id and e.kind = 'out')
                       then 'out' else 'in' end,
        'leader', r.user_id = f.leader, 'you', r.user_id = p_user) order by r.created_at, r.user_id), '[]'::jsonb)
      from public.boss_runs r
      join public.profiles p on p.id = r.user_id
      left join public.characters c on c.user_id = r.user_id
      where r.coop_fight = f.id
        and (r.user_id = p_user or (not public.blocked_between(p_user, r.user_id) and public.friend_reason(r.user_id) is null))),
    'feed', (
      select coalesce(jsonb_agg(jsonb_build_object('public_id', x.public_id, 'name', x.name, 'kind', x.kind, 'emote', x.emote, 'at', x.created_at)
                                order by x.created_at desc, x.id desc), '[]'::jsonb)
      from (
        select e.id, p.public_id, case when c.name is not null and public.name_ok(c.name) then c.name end as name, e.kind, e.emote, e.created_at
        from public.coop_events e
        join public.profiles p on p.id = e.user_id
        left join public.characters c on c.user_id = e.user_id
        where e.fight_id = f.id
          and (e.user_id = p_user or (not public.blocked_between(p_user, e.user_id) and public.friend_reason(e.user_id) is null))
        order by e.created_at desc, e.id desc
        limit 6) x),
    'you', (
      select jsonb_build_object(
        'run_id', r.id, 'hearts', r.hearts, 'right', r.right_count, 'status', r.status,
        'helpers', public.helpers_state(r.user_id, r.second_chance_used, r.fifty_used, r.hidden_options),
        'question', case when f.status = 'active' and r.status = 'active' then public.question_payload(r.current_question_id) end,
        'reward', r.coop_reward, 'won', r.status = 'won')
      from public.boss_runs r where r.coop_fight = f.id and r.user_id = p_user))
  from public.coop_fights f where f.id = p_fight
$$;

create or replace function public.coop_emote(p_fight uuid, p_emote text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if not exists (select 1 from public.boss_runs where coop_fight = p_fight and user_id = v_uid) then
    raise exception 'Fight not found' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.coop_fights where id = p_fight and status in ('forming', 'active')) then
    raise exception 'This fight has ended' using errcode = 'P0001';
  end if;
  if p_emote is null or p_emote not in ('wave', 'cheer', 'clap', 'thumbs_up', 'good_luck', 'well_done') then
    raise exception 'Unknown emote' using errcode = '22023';
  end if;
  if not public.coop_can_emote(v_uid) then raise exception 'Chat is off' using errcode = 'P0001'; end if;
  -- Hidden, banned, or on either side of a block with another fighter: no emotes (the feed is seen by every fighter).
  if public.friend_reason(v_uid) is not null
     or exists (select 1 from public.boss_runs r where r.coop_fight = p_fight and r.user_id <> v_uid and public.blocked_between(v_uid, r.user_id)) then
    raise exception 'Chat is off' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext('coop_emote:' || v_uid::text));
  if exists (select 1 from public.coop_events where user_id = v_uid and kind = 'emote' and created_at > now() - interval '2 seconds') then
    raise exception 'Too fast' using errcode = 'P0001';
  end if;
  insert into public.coop_events (fight_id, user_id, kind, emote) values (p_fight, v_uid, 'emote', p_emote);
end $$;

revoke execute on function public.coop_view(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.coop_emote(uuid, text) from public, anon;
grant execute on function public.coop_emote(uuid, text) to authenticated;
