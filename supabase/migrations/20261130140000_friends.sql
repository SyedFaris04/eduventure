-- Friends and friend chat (decision #77). The owner chose "same as the camp board":
-- - who may have friends follows board_reason: a known age, visible, not an adult guest, minors with an approving
--   parent (who can also turn friend chat off);
-- - friends only by a friend code shared in person, never strangers or search;
-- - 13 and over type filtered text (text_ok: no phone numbers, emails, links, contact apps or blocked words);
--   under-13s, and anyone writing to them, use ready-made phrases;
-- - blocks hide a friend, reports hide the message from the reader and keep it for moderators.
-- Everything goes through the functions below; players read and write none of these tables directly.

alter table public.guardianships add column friend_chat boolean not null default true;
alter table public.player_reports add column evidence text check (char_length(evidence) <= 400);

create table public.friend_codes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z2-9]{6}$'),
  created_at timestamptz not null default now()
);
create table public.friend_requests (
  from_user uuid not null references auth.users (id) on delete cascade,
  to_user uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (from_user, to_user)
);
create index friend_requests_to on public.friend_requests (to_user);
create table public.friendships (
  user_a uuid not null references auth.users (id) on delete cascade,
  user_b uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);
create index friendships_b on public.friendships (user_b);
create table public.friend_messages (
  id bigint generated always as identity primary key,
  from_user uuid not null references auth.users (id) on delete cascade,
  to_user uuid not null references auth.users (id) on delete cascade,
  phrase text check (phrase ~ '^(p(0[1-9]|1[0-9]|20)|f0[1-8])$'),
  body text check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  hidden boolean not null default false,
  check (phrase is not null or body is not null)
);
create index friend_messages_pair on public.friend_messages (from_user, to_user, created_at desc);
create index friend_messages_unread on public.friend_messages (to_user) where read_at is null;
-- When a player was last in the game (for "online" on the friend list; kept only as a time, never a place).
create table public.player_presence (
  user_id uuid primary key references auth.users (id) on delete cascade,
  seen_at timestamptz not null default now()
);

revoke all on public.friend_codes, public.friend_requests, public.friendships, public.friend_messages, public.player_presence from anon, authenticated;
alter table public.friend_codes enable row level security;
alter table public.friend_requests enable row level security;
alter table public.friendships enable row level security;
alter table public.friend_messages enable row level security;
alter table public.player_presence enable row level security;

------------------------------------------------------------------------------------------
-- Who may do what (internal)
------------------------------------------------------------------------------------------
/** Null when the player may have friends; otherwise why not (the camp board's reasons, without its own switch). */
create or replace function public.friend_reason(p_user uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_reason text := public.board_reason(p_user);
begin
  -- The board's parent switch and an under-13's "chat off" are about writing, not about having friends.
  return case when v_reason in ('parent_off', 'chat_off') then null else v_reason end;
end $$;

/** 'typed', 'phrases' or 'none': how this player may chat right now. */
create or replace function public.chat_level(p_user uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_band text := public.age_band_for((select birth_year from public.profiles where id = p_user));
begin
  if public.friend_reason(p_user) is not null then return 'none'; end if;
  if not coalesce((select friend_chat from public.guardianships where child_id = p_user), true) then return 'none'; end if;
  if v_band = 'under13' and coalesce((select chat_mode from public.parental_settings where user_id = p_user), 'preset') = 'off' then return 'none'; end if;
  return case when v_band in ('teen', 'adult') then 'typed' else 'phrases' end;
end $$;

/** How two players may chat: the lower of the two. */
create or replace function public.pair_chat(p_a uuid, p_b uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when 'none' in (public.chat_level(p_a), public.chat_level(p_b)) then 'none'
    when 'phrases' in (public.chat_level(p_a), public.chat_level(p_b)) then 'phrases'
    else 'typed' end
$$;

create or replace function public.are_friends(p_a uuid, p_b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.friendships where user_a = least(p_a, p_b) and user_b = greatest(p_a, p_b))
$$;

/** Either has blocked the other (blocks are kept by public id). */
create or replace function public.blocked_between(p_a uuid, p_b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.player_blocks k join public.profiles p on p.public_id = k.blocked_public_id
    where (k.user_id = p_a and p.id = p_b) or (k.user_id = p_b and p.id = p_a))
$$;

/** The friend behind a public id, if they are my friend and nothing stands between us; otherwise an error. */
create or replace function public.friend_by_public_id(p_uid uuid, p_public_id uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  v_other uuid := (select id from public.profiles where public_id = p_public_id);
begin
  if v_other is null or not public.are_friends(p_uid, v_other) or public.blocked_between(p_uid, v_other)
     or public.friend_reason(v_other) is not null then
    raise exception 'Not friends' using errcode = 'P0002';
  end if;
  return v_other;
end $$;

------------------------------------------------------------------------------------------
-- Codes, requests and the list
------------------------------------------------------------------------------------------
create or replace function public.ensure_friend_code(p_uid uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_code text := (select code from public.friend_codes where user_id = p_uid);
  v_try int := 0;
begin
  while v_code is null and v_try < 10 loop
    v_try := v_try + 1;
    v_code := (select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '') from generate_series(1, 6));
    begin
      insert into public.friend_codes (user_id, code) values (p_uid, v_code);
    exception when unique_violation then
      v_code := (select code from public.friend_codes where user_id = p_uid);
    end;
  end loop;
  return v_code;
end $$;

/** A new code, for when the old one was shared too widely. Pending requests stay. */
create or replace function public.new_friend_code() returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if public.friend_reason(v_uid) is not null then raise exception 'You cannot add friends' using errcode = '42501'; end if;
  delete from public.friend_codes where user_id = v_uid;
  return public.ensure_friend_code(v_uid);
end $$;

create or replace function public.add_friend(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_reason text;
  v_other uuid;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_reason := public.friend_reason(v_uid);
  if v_reason is not null then raise exception 'You cannot add friends: %', v_reason using errcode = '42501'; end if;
  select user_id into v_other from public.friend_codes where code = upper(btrim(coalesce(p_code, '')));
  -- Yourself, nobody, someone who can't have friends now and a block all look the same.
  if v_other is null or v_other = v_uid or public.friend_reason(v_other) is not null or public.blocked_between(v_uid, v_other) then
    raise exception 'No player with that code' using errcode = 'P0002';
  end if;
  if public.are_friends(v_uid, v_other) then raise exception 'Already friends' using errcode = 'P0001'; end if;
  if (select count(*) from public.friendships where v_uid in (user_a, user_b)) >= 50 then
    raise exception 'Your friend list is full' using errcode = 'P0001';
  end if;
  if (select count(*) from public.friend_requests where from_user = v_uid and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Too many requests today' using errcode = 'P0001';
  end if;
  -- They asked first: friends at once.
  if exists (select 1 from public.friend_requests where from_user = v_other and to_user = v_uid) then
    delete from public.friend_requests where (from_user, to_user) in ((v_other, v_uid), (v_uid, v_other));
    insert into public.friendships (user_a, user_b) values (least(v_uid, v_other), greatest(v_uid, v_other)) on conflict do nothing;
    return jsonb_build_object('status', 'friends');
  end if;
  insert into public.friend_requests (from_user, to_user) values (v_uid, v_other) on conflict do nothing;
  return jsonb_build_object('status', 'requested');
end $$;

create or replace function public.answer_friend_request(p_public_id uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_other uuid := (select id from public.profiles where public_id = p_public_id);
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  delete from public.friend_requests where from_user = v_other and to_user = v_uid;
  if not found then raise exception 'No such request' using errcode = 'P0002'; end if;
  if p_accept then
    if public.friend_reason(v_uid) is not null or public.friend_reason(v_other) is not null or public.blocked_between(v_uid, v_other) then
      raise exception 'You cannot be friends right now' using errcode = 'P0001';
    end if;
    if (select count(*) from public.friendships where v_uid in (user_a, user_b)) >= 50 then
      raise exception 'Your friend list is full' using errcode = 'P0001';
    end if;
    insert into public.friendships (user_a, user_b) values (least(v_uid, v_other), greatest(v_uid, v_other)) on conflict do nothing;
  end if;
end $$;

/** Ends a friendship, or withdraws a request either way. */
create or replace function public.remove_friend(p_public_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_other uuid := (select id from public.profiles where public_id = p_public_id);
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  delete from public.friendships where user_a = least(v_uid, v_other) and user_b = greatest(v_uid, v_other);
  delete from public.friend_requests where (from_user, to_user) in ((v_uid, v_other), (v_other, v_uid));
end $$;

/** Marks this player as in the game now (the client calls it every minute while open). */
create or replace function public.ping_presence() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return; end if;
  insert into public.player_presence (user_id) values (auth.uid())
    on conflict (user_id) do update set seen_at = now() where public.player_presence.seen_at < now() - interval '30 seconds';
end $$;

create or replace function public.friend_card(p_me uuid, p_other uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('public_id', p.public_id,
    'name', case when c.name is not null and public.name_ok(c.name) then c.name end,
    'level', (select level from public.player_xp where user_id = p_other))
  from public.profiles p left join public.characters c on c.user_id = p.id
  where p.id = p_other
$$;

/** My rights, my code, my friends (online, how we may chat, unread messages) and requests both ways. */
create or replace function public.my_friends() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_reason text;
  v_chat text;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_reason := public.friend_reason(v_uid);
  v_chat := public.chat_level(v_uid);
  return jsonb_build_object(
    'rights', jsonb_build_object('can_friend', v_reason is null, 'can_chat', v_chat <> 'none', 'can_type', v_chat = 'typed', 'reason', v_reason),
    'code', case when v_reason is null then public.ensure_friend_code(v_uid) end,
    'friends', coalesce((
      select jsonb_agg(public.friend_card(v_uid, o.other) || jsonb_build_object(
        'online', exists (select 1 from public.player_presence s where s.user_id = o.other and s.seen_at > now() - interval '2 minutes'),
        'chat', public.pair_chat(v_uid, o.other),
        'unread', (select count(*) from public.friend_messages m where m.from_user = o.other and m.to_user = v_uid and m.read_at is null and not m.hidden))
        order by o.since)
      from (select case when f.user_a = v_uid then f.user_b else f.user_a end as other, f.created_at as since
            from public.friendships f where v_uid in (f.user_a, f.user_b)) o
      where public.friend_reason(o.other) is null and not public.blocked_between(v_uid, o.other)), '[]'::jsonb),
    'incoming', coalesce((
      select jsonb_agg(public.friend_card(v_uid, r.from_user) order by r.created_at)
      from public.friend_requests r
      where r.to_user = v_uid and public.friend_reason(r.from_user) is null and not public.blocked_between(v_uid, r.from_user)), '[]'::jsonb),
    'outgoing', coalesce((
      select jsonb_agg(public.friend_card(v_uid, r.to_user) order by r.created_at)
      from public.friend_requests r where r.from_user = v_uid), '[]'::jsonb));
end $$;

------------------------------------------------------------------------------------------
-- Chat
------------------------------------------------------------------------------------------
create or replace function public.send_friend_message(p_public_id uuid, p_phrase text, p_body text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_other uuid;
  v_body text := nullif(btrim(coalesce(p_body, '')), '');
  v_chat text;
  v_problem text;
  v_id bigint;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if public.chat_level(v_uid) = 'none' then raise exception 'You cannot chat right now' using errcode = '42501'; end if;
  v_other := public.friend_by_public_id(v_uid, p_public_id);
  v_chat := public.pair_chat(v_uid, v_other);
  if v_chat = 'none' then raise exception 'Your friend cannot chat right now' using errcode = 'P0001'; end if;
  if (p_phrase is null) = (v_body is null) then raise exception 'A phrase or a message' using errcode = '22023'; end if;
  if p_phrase is not null and p_phrase !~ '^(p(0[1-9]|1[0-9]|20)|f0[1-8])$' then raise exception 'Unknown phrase' using errcode = '22023'; end if;
  if v_body is not null then
    if v_chat <> 'typed' then raise exception 'Ready-made phrases only' using errcode = '42501'; end if;
    if char_length(v_body) > 200 then raise exception 'Too long' using errcode = '22023'; end if;
    v_problem := public.text_ok(v_body);
    if v_problem is not null then raise exception 'Not allowed: %', v_problem using errcode = '22023'; end if;
  end if;
  if (select count(*) from public.friend_messages where from_user = v_uid and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'Slow down' using errcode = 'P0001';
  end if;
  if (select count(*) from public.friend_messages where from_user = v_uid and created_at > now() - interval '1 day') >= 300 then
    raise exception 'Too many messages today' using errcode = 'P0001';
  end if;
  -- Messages are kept 30 days, unless reported (like the camp board, tidied as people write).
  delete from public.friend_messages
    where ((from_user = v_uid and to_user = v_other) or (from_user = v_other and to_user = v_uid)) and created_at < now() - interval '30 days' and not hidden;
  insert into public.friend_messages (from_user, to_user, phrase, body) values (v_uid, v_other, p_phrase, v_body) returning id into v_id;
  return jsonb_build_object('id', v_id, 'mine', true, 'phrase', p_phrase, 'body', v_body, 'created_at', now());
end $$;

/** The last 50 messages with a friend, oldest first; their messages to me are marked read. */
create or replace function public.friend_chat(p_public_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_other uuid;
  v_typed boolean;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_other := public.friend_by_public_id(v_uid, p_public_id);
  v_typed := public.chat_level(v_uid) = 'typed';
  update public.friend_messages set read_at = now() where from_user = v_other and to_user = v_uid and read_at is null;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', m.id, 'mine', m.from_user = v_uid, 'phrase', m.phrase, 'body', m.body, 'created_at', m.created_at) order by m.id)
    from (select * from public.friend_messages
          where ((from_user = v_uid and to_user = v_other) or (from_user = v_other and to_user = v_uid))
            and not (hidden and to_user = v_uid)
            -- A reader who may not see typed text never gets any (should a rule change after it was sent).
            and (v_typed or body is null)
          order by id desc limit 50) m), '[]'::jsonb);
end $$;

/** Reports a friend's message: hidden from me at once, kept with the report for moderators. */
create or replace function public.report_friend_message(p_id bigint, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_m public.friend_messages;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if p_reason not in ('bad_behaviour', 'other') then raise exception 'Unknown reason' using errcode = '22023'; end if;
  select * into v_m from public.friend_messages where id = p_id and to_user = v_uid;
  if not found then raise exception 'No such message' using errcode = 'P0002'; end if;
  if (select count(*) from public.player_reports where reporter_id = v_uid and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'Too many reports today' using errcode = 'P0001';
  end if;
  update public.friend_messages set hidden = true where id = p_id;
  insert into public.player_reports (reporter_id, reported_public_id, reason, place, evidence)
  values (v_uid, (select public_id from public.profiles where id = v_m.from_user), p_reason, 'friend_chat', coalesce(v_m.body, 'phrase ' || v_m.phrase));
end $$;

------------------------------------------------------------------------------------------
-- Parents and moderators
------------------------------------------------------------------------------------------
create or replace function public.set_child_friend_chat(p_child uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.own_child(p_child);
  update public.guardianships set friend_chat = coalesce(p_on, true) where child_id = p_child;
end $$;

create or replace function public.my_children() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('child_id', g.child_id, 'name', c.name, 'approved_at', g.approved_at,
    'daily_limit', g.daily_limit, 'visible', not g.hidden_by_parent, 'board_writing', g.board_writing, 'friend_chat', g.friend_chat)
    order by g.approved_at), '[]'::jsonb)
  from public.guardianships g left join public.characters c on c.user_id = g.child_id
  where g.guardian_id = auth.uid()
$$;

create or replace function public.open_reports() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_role(array['admin', 'moderator']) then raise exception 'Not allowed' using errcode = '42501'; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'reported_public_id', r.reported_public_id, 'name', c.name,
      'reason', r.reason, 'place', r.place, 'evidence', r.evidence, 'created_at', r.created_at,
      'open_count', (select count(*) from public.player_reports o where o.reported_public_id = r.reported_public_id and o.status = 'open'))
      order by r.created_at desc), '[]'::jsonb)
    from public.player_reports r
    left join public.profiles p on p.public_id = r.reported_public_id
    left join public.characters c on c.user_id = p.id
    where r.status = 'open');
end $$;

revoke execute on function public.friend_reason(uuid), public.chat_level(uuid), public.pair_chat(uuid, uuid), public.are_friends(uuid, uuid),
  public.blocked_between(uuid, uuid), public.friend_by_public_id(uuid, uuid), public.ensure_friend_code(uuid), public.friend_card(uuid, uuid)
  from public, anon, authenticated;
revoke execute on function public.new_friend_code(), public.add_friend(text), public.answer_friend_request(uuid, boolean), public.remove_friend(uuid),
  public.ping_presence(), public.my_friends(), public.send_friend_message(uuid, text, text), public.friend_chat(uuid),
  public.report_friend_message(bigint, text), public.set_child_friend_chat(uuid, boolean) from public, anon;
grant execute on function public.new_friend_code(), public.add_friend(text), public.answer_friend_request(uuid, boolean), public.remove_friend(uuid),
  public.ping_presence(), public.my_friends(), public.send_friend_message(uuid, text, text), public.friend_chat(uuid),
  public.report_friend_message(bigint, text), public.set_child_friend_chat(uuid, boolean) to authenticated;
