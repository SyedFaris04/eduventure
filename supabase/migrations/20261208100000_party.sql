-- Parties (Phase 6, decision #95; spec docs/superpowers/specs/2026-12-08-co-op-party-design.md). Friends added by
-- code team up, 2–4 at a time: every member must be friends with every other member and pass the friend rules
-- (friend_reason), and nobody in a party may have blocked anybody else in it. Party lines are eight ready-made lines
-- that follow each player's chat level. A member's island and room copy are kept only while they are in a party, and
-- shown only to it. Everything goes through functions; the time rules (offline after 30 s, removed after 5 minutes,
-- invitations for 2 minutes) run inside the polls through party_move_on.

create table public.parties (
  id uuid primary key default gen_random_uuid(),
  leader uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.party_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  party_id uuid not null references public.parties (id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  place text,
  slot int
);
create index party_members_party on public.party_members (party_id);
create table public.party_invites (
  id uuid primary key default gen_random_uuid(),
  party_id uuid references public.parties (id) on delete set null,
  from_user uuid not null references auth.users (id) on delete cascade,
  to_user uuid not null references auth.users (id) on delete cascade,
  status text not null default 'waiting' check (status in ('waiting', 'accepted', 'declined', 'expired')),
  created_at timestamptz not null default now()
);
create index party_invites_to on public.party_invites (to_user) where status = 'waiting';
create index party_invites_from on public.party_invites (from_user, created_at);
create index party_invites_party on public.party_invites (party_id) where status = 'waiting';
create table public.party_lines (
  id bigint generated always as identity primary key,
  party_id uuid not null references public.parties (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  line text not null check (line in ('ready', 'come_to_boss', 'wait_for_me', 'on_my_way', 'good_job', 'thanks', 'one_more', 'bye')),
  created_at timestamptz not null default now()
);
create index party_lines_party on public.party_lines (party_id, created_at desc);
create index party_lines_user on public.party_lines (user_id, created_at desc);

alter table public.parties enable row level security;
alter table public.party_members enable row level security;
alter table public.party_invites enable row level security;
alter table public.party_lines enable row level security;
revoke all on public.parties, public.party_members, public.party_invites, public.party_lines from anon, authenticated;

------------------------------------------------------------------------------------------
-- Internal helpers
------------------------------------------------------------------------------------------

/** Puts the leader right (the member who joined first) and ends a party of one with no invitation still waiting. */
create or replace function public.party_settle(p_party uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_count int;
begin
  select count(*) into v_count from public.party_members where party_id = p_party;
  if v_count = 0 then
    delete from public.parties where id = p_party;
    return;
  end if;
  update public.parties p set leader = (select m.user_id from public.party_members m where m.party_id = p.id order by m.joined_at, m.user_id limit 1)
  where p.id = p_party and not exists (select 1 from public.party_members m where m.party_id = p.id and m.user_id = p.leader);
  if v_count < 2 and not exists (select 1 from public.party_invites i
                                 where i.party_id = p_party and i.status = 'waiting' and i.created_at > now() - interval '2 minutes') then
    delete from public.parties where id = p_party;
  end if;
end $$;

/** A player leaves their party (if any); the party then settles. */
create or replace function public.party_leave_user(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_party uuid;
begin
  delete from public.party_members where user_id = p_user returning party_id into v_party;
  if v_party is not null then perform public.party_settle(v_party); end if;
end $$;

/**
 * The time and safety rules, run inside the polls: old invitations expire; members unseen for 5 minutes, or who may
 * no longer party, leave; of any two members who aren't friends (or have blocked each other), the later to join leaves.
 */
create or replace function public.party_move_on(p_party uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_out uuid;
begin
  update public.party_invites set status = 'expired'
  where party_id = p_party and status = 'waiting' and created_at <= now() - interval '2 minutes';
  for v_out in
    select m.user_id from public.party_members m
    where m.party_id = p_party and (m.last_seen <= now() - interval '5 minutes' or public.friend_reason(m.user_id) is not null)
  loop
    perform public.party_leave_user(v_out);
  end loop;
  loop
    select b.user_id into v_out
    from public.party_members a join public.party_members b on b.party_id = a.party_id
      and (a.joined_at, a.user_id) < (b.joined_at, b.user_id)
    where a.party_id = p_party and (not public.are_friends(a.user_id, b.user_id) or public.blocked_between(a.user_id, b.user_id))
    order by b.joined_at desc, b.user_id desc
    limit 1;
    exit when v_out is null;
    perform public.party_leave_user(v_out);
    v_out := null;
  end loop;
  perform public.party_settle(p_party);
end $$;

/** Malaysia midnight today, for the daily limits. */
create or replace function public.party_day_start() returns timestamptz
language sql stable set search_path = '' as $$
  select date_trunc('day', now() at time zone 'Asia/Kuala_Lumpur') at time zone 'Asia/Kuala_Lumpur'
$$;

------------------------------------------------------------------------------------------
-- Inviting, answering, leaving, lines
------------------------------------------------------------------------------------------

create or replace function public.invite_to_party(p_public_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_to uuid;
  v_party uuid;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if public.friend_reason(v_uid) is not null then raise exception 'You cannot join parties' using errcode = 'P0001'; end if;
  select id into v_to from public.profiles where public_id = p_public_id;
  if v_to is null or v_to = v_uid then raise exception 'No player with that id' using errcode = 'P0001'; end if;
  if public.friend_reason(v_to) is not null then raise exception 'That player can''t join parties' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('party-user:' || v_uid::text));

  select party_id into v_party from public.party_members where user_id = v_uid;
  if v_party is not null then
    update public.party_members set last_seen = now() where user_id = v_uid;
    perform public.party_move_on(v_party);
    select party_id into v_party from public.party_members where user_id = v_uid;
  end if;
  if v_party is not null and exists (select 1 from public.party_members where party_id = v_party and user_id = v_to) then
    raise exception 'Already in your party' using errcode = 'P0001';
  end if;
  if not public.are_friends(v_uid, v_to) or public.blocked_between(v_uid, v_to)
     or exists (select 1 from public.party_members m where m.party_id = v_party
                and (not public.are_friends(m.user_id, v_to) or public.blocked_between(m.user_id, v_to))) then
    raise exception 'Only friends can be invited' using errcode = 'P0001';
  end if;
  if (select count(*) from public.party_members where party_id = v_party) >= 4 then
    raise exception 'This party is full' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.party_invites where from_user = v_uid and to_user = v_to and status = 'waiting'
             and created_at > now() - interval '2 minutes') then
    raise exception 'Already invited' using errcode = 'P0001';
  end if;
  if (select count(*) from public.party_invites where from_user = v_uid and created_at >= public.party_day_start()) >= 20 then
    raise exception 'Too many invitations today' using errcode = 'P0001';
  end if;

  if v_party is null then
    insert into public.parties (leader) values (v_uid) returning id into v_party;
    insert into public.party_members (user_id, party_id) values (v_uid, v_party);
  end if;
  insert into public.party_invites (party_id, from_user, to_user) values (v_party, v_uid, v_to);
end $$;

create or replace function public.answer_party_invite(p_invite uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.party_invites;
  v_mine uuid;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select * into v_inv from public.party_invites where id = p_invite and to_user = v_uid and status = 'waiting' for update;
  if not found then raise exception 'Invitation not found' using errcode = 'P0001'; end if;
  if v_inv.created_at <= now() - interval '2 minutes' then raise exception 'Invitation expired' using errcode = 'P0001'; end if;
  if v_inv.party_id is null then raise exception 'That party has ended' using errcode = 'P0001'; end if;
  if not coalesce(p_accept, false) then
    update public.party_invites set status = 'declined' where id = v_inv.id;
    perform public.party_settle(v_inv.party_id);
    return;
  end if;

  perform pg_advisory_xact_lock(hashtext('party:' || v_inv.party_id::text));
  select party_id into v_mine from public.party_members where user_id = v_uid;
  if v_mine is not null then raise exception 'Leave your party first' using errcode = 'P0001'; end if;
  if public.friend_reason(v_uid) is not null then raise exception 'You cannot join parties' using errcode = 'P0001'; end if;
  perform public.party_move_on(v_inv.party_id);
  if not exists (select 1 from public.parties where id = v_inv.party_id) then
    raise exception 'That party has ended' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.party_members m where m.party_id = v_inv.party_id
             and (not public.are_friends(m.user_id, v_uid) or public.blocked_between(m.user_id, v_uid))) then
    raise exception 'Only friends can join' using errcode = 'P0001';
  end if;
  if (select count(*) from public.party_members where party_id = v_inv.party_id) >= 4 then
    raise exception 'This party is full' using errcode = 'P0001';
  end if;
  insert into public.party_members (user_id, party_id) values (v_uid, v_inv.party_id);
  update public.party_invites set status = 'accepted' where id = v_inv.id;
end $$;

create or replace function public.leave_party() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  perform public.party_leave_user(auth.uid());
end $$;

create or replace function public.say_party(p_line text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_party uuid;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select party_id into v_party from public.party_members where user_id = v_uid;
  if v_party is null then raise exception 'Not in a party' using errcode = 'P0001'; end if;
  if public.chat_level(v_uid) = 'none' then raise exception 'Chat is off' using errcode = 'P0001'; end if;
  if p_line is null or p_line not in ('ready', 'come_to_boss', 'wait_for_me', 'on_my_way', 'good_job', 'thanks', 'one_more', 'bye') then
    raise exception 'Unknown line' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext('party-line:' || v_uid::text));
  if exists (select 1 from public.party_lines where user_id = v_uid and created_at > now() - interval '3 seconds') then
    raise exception 'Too fast' using errcode = 'P0001';
  end if;
  if (select count(*) from public.party_lines where user_id = v_uid and created_at >= public.party_day_start()) >= 200 then
    raise exception 'Too many lines today' using errcode = 'P0001';
  end if;
  insert into public.party_lines (party_id, user_id, line) values (v_party, v_uid, p_line);
end $$;

------------------------------------------------------------------------------------------
-- The party poll
------------------------------------------------------------------------------------------

/**
 * Polled every 3 s in a party (5 s otherwise). Records the caller's poll, island (one of the five room islands, else
 * null) and room copy, moves the party on, and returns the party, its last lines (for players who may chat) and the
 * invitations waiting for the caller.
 */
create or replace function public.my_party(p_place text default null, p_slot int default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_party uuid;
  v_leader uuid;
  v_party_json jsonb := null;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select party_id into v_party from public.party_members where user_id = v_uid;
  if v_party is not null then
    update public.party_members set last_seen = now(),
      place = case when p_place in ('greenhaven', 'science_island', 'mathematics_mountains', 'technology_city', 'language_kingdom') then p_place end,
      slot = case when p_slot between 0 and 49 then p_slot end
    where user_id = v_uid;
    perform public.party_move_on(v_party);
    select party_id into v_party from public.party_members where user_id = v_uid;
  end if;
  if v_party is not null then
    select leader into v_leader from public.parties where id = v_party;
    v_party_json := jsonb_build_object(
      'id', v_party,
      'can_say', public.chat_level(v_uid) <> 'none',
      'members', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'public_id', p.public_id,
          'name', case when c.name is not null and public.name_ok(c.name) then c.name end,
          'appearance', c.appearance,
          'leader', m.user_id = v_leader,
          'online', m.last_seen > now() - interval '30 seconds',
          'place', m.place,
          'slot', m.slot,
          'you', m.user_id = v_uid) order by m.joined_at, m.user_id), '[]'::jsonb)
        from public.party_members m
        join public.profiles p on p.id = m.user_id
        left join public.characters c on c.user_id = m.user_id
        where m.party_id = v_party),
      'lines', case when public.chat_level(v_uid) = 'none' then '[]'::jsonb else (
        select coalesce(jsonb_agg(jsonb_build_object(
          'public_id', l.public_id, 'name', l.name, 'line', l.line, 'at', l.created_at) order by l.created_at desc), '[]'::jsonb)
        from (
          select p.public_id, case when c.name is not null and public.name_ok(c.name) then c.name end as name, pl.line, pl.created_at
          from public.party_lines pl
          join public.profiles p on p.id = pl.user_id
          left join public.characters c on c.user_id = pl.user_id
          where pl.party_id = v_party and pl.created_at > now() - interval '1 day'
          order by pl.created_at desc
          limit 5) l) end);
  end if;
  return jsonb_build_object(
    'party', v_party_json,
    'invites', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'invite_id', i.id,
        'from', jsonb_build_object('public_id', p.public_id, 'name', case when c.name is not null and public.name_ok(c.name) then c.name end),
        'expires_at', i.created_at + interval '2 minutes') order by i.created_at), '[]'::jsonb)
      from public.party_invites i
      join public.profiles p on p.id = i.from_user
      left join public.characters c on c.user_id = i.from_user
      where i.to_user = v_uid and i.status = 'waiting' and i.party_id is not null and i.created_at > now() - interval '2 minutes'));
end $$;

------------------------------------------------------------------------------------------
-- Unfriending and blocking
------------------------------------------------------------------------------------------

/** Unfriending a party member: the one who was unfriended leaves (neither did it: the later to join). */
create or replace function public.party_after_unfriend() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_pa uuid;
  v_pb uuid;
  v_out uuid;
begin
  select party_id into v_pa from public.party_members where user_id = old.user_a;
  select party_id into v_pb from public.party_members where user_id = old.user_b;
  if v_pa is null or v_pa is distinct from v_pb then return old; end if;
  v_out := case
    when auth.uid() = old.user_a then old.user_b
    when auth.uid() = old.user_b then old.user_a
    else (select user_id from public.party_members where user_id in (old.user_a, old.user_b) order by joined_at desc, user_id desc limit 1)
  end;
  perform public.party_leave_user(v_out);
  return old;
end $$;
create trigger friendships_party after delete on public.friendships for each row execute function public.party_after_unfriend();

/** Blocking a party member: the blocked player leaves. */
create or replace function public.party_after_block() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_blocked uuid;
begin
  select id into v_blocked from public.profiles where public_id = new.blocked_public_id;
  if v_blocked is not null and exists (
    select 1 from public.party_members a join public.party_members b on b.party_id = a.party_id
    where a.user_id = new.user_id and b.user_id = v_blocked) then
    perform public.party_leave_user(v_blocked);
  end if;
  return new;
end $$;
create trigger player_blocks_party after insert on public.player_blocks for each row execute function public.party_after_block();

------------------------------------------------------------------------------------------
-- Daily tidy: old lines and invitations go; every party is moved on.
------------------------------------------------------------------------------------------
create or replace function public.tidy_party() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_party uuid;
begin
  delete from public.party_lines where created_at < now() - interval '1 day';
  delete from public.party_invites where created_at < now() - interval '1 day';
  for v_party in select id from public.parties loop
    perform public.party_move_on(v_party);
  end loop;
end $$;
select cron.schedule('tidy-party', '30 19 * * *', 'select public.tidy_party()');

revoke execute on function public.party_settle(uuid), public.party_leave_user(uuid), public.party_move_on(uuid), public.party_day_start(),
  public.party_after_unfriend(), public.party_after_block(), public.tidy_party() from public, anon, authenticated;
revoke execute on function public.invite_to_party(uuid), public.answer_party_invite(uuid, boolean), public.leave_party(),
  public.say_party(text), public.my_party(text, int) from public, anon;
grant execute on function public.invite_to_party(uuid), public.answer_party_invite(uuid, boolean), public.leave_party(),
  public.say_party(text), public.my_party(text, int) to authenticated;
