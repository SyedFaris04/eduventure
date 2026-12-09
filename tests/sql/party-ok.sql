-- Run: npx supabase db query --remote --yes -f tests/sql/party-ok.sql → the run ends with the error
-- "party-ok: ok=true fails={}". The block always raises at the end, so every row it writes is rolled back.
-- Parties (decision #95): the rules that depend on time. A member unseen for 5 minutes leaves and the member who
-- joined first leads; a party of one ends unless an invitation is still waiting; an invitation lasts 2 minutes; a
-- member is offline after 30 seconds; a party holds 4 and a player sends at most 20 invitations a day. The five newest
-- test accounts are made adult account holders and friends for the check (rolled back).
do $$
declare
  u1 uuid;
  u2 uuid;
  u3 uuid;
  u4 uuid;
  u5 uuid;
  v_fails text[] := '{}';
  v_msg text;
  v_t text;
  v_party uuid;
  v_inv uuid;
  v_j jsonb;
begin
  select x.id into u1 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1;
  select x.id into u2 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1 offset 1;
  select x.id into u3 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1 offset 2;
  update public.profiles set birth_year = 2000, is_guest = false, multiplayer_banned = false where id in (u1, u2, u3);
  delete from public.guardianships where child_id in (u1, u2, u3);
  update public.user_privacy_settings set visible_to_others = true where user_id in (u1, u2, u3);
  delete from public.player_blocks where user_id in (u1, u2, u3);
  insert into public.friendships (user_a, user_b)
    select least(a, b), greatest(a, b) from (values (u1, u2), (u1, u3), (u2, u3)) v(a, b) on conflict do nothing;

  -- Players can't read or write the party tables; everything goes through functions.
  foreach v_t in array array['parties', 'party_members', 'party_invites', 'party_lines'] loop
    if to_regclass('public.' || v_t) is null then
      v_fails := v_fails || (v_t || ' missing');
    elsif has_table_privilege('authenticated', 'public.' || v_t, 'SELECT') or has_table_privilege('anon', 'public.' || v_t, 'SELECT')
       or has_table_privilege('authenticated', 'public.' || v_t, 'INSERT') or has_table_privilege('authenticated', 'public.' || v_t, 'UPDATE') then
      v_fails := v_fails || (v_t || ' open to players');
    end if;
  end loop;
  if to_regprocedure('public.party_move_on(uuid)') is null or to_regprocedure('public.party_leave_user(uuid)') is null then
    raise exception 'party-ok: ok=false fails=% (rolled back)', v_fails || 'party helpers missing'::text;
  end if;
  if has_function_privilege('authenticated', 'public.party_move_on(uuid)', 'execute')
     or has_function_privilege('authenticated', 'public.party_leave_user(uuid)', 'execute') then
    v_fails := v_fails || 'party helpers callable by players'::text;
  end if;
  delete from public.party_members where user_id in (u1, u2, u3);

  -- The leader, unseen for 6 minutes, leaves; the member who joined first leads; members seen lately stay.
  insert into public.parties (leader) values (u1) returning id into v_party;
  insert into public.party_members (user_id, party_id, joined_at, last_seen) values
    (u1, v_party, now() - interval '10 minutes', now() - interval '6 minutes'),
    (u2, v_party, now() - interval '9 minutes', now() - interval '20 seconds'),
    (u3, v_party, now() - interval '8 minutes', now() - interval '5 seconds');
  perform public.party_move_on(v_party);
  if exists (select 1 from public.party_members where user_id = u1) then v_fails := v_fails || 'unseen 6 minutes: kept'::text; end if;
  if (select leader from public.parties where id = v_party) is distinct from u2 then
    v_fails := v_fails || 'leader did not pass to the first to join'::text;
  end if;
  if (select count(*) from public.party_members where party_id = v_party) <> 2 then v_fails := v_fails || 'members seen lately removed'::text; end if;

  -- A party of one stays while an invitation is waiting.
  delete from public.party_members where user_id = u3;
  insert into public.party_invites (party_id, from_user, to_user, created_at) values (v_party, u2, u3, now() - interval '1 minute')
    returning id into v_inv;
  perform public.party_move_on(v_party);
  if not exists (select 1 from public.parties where id = v_party) then v_fails := v_fails || 'one member and a waiting invitation: ended'::text; end if;

  -- After 2 minutes the invitation has expired: answering it says so; then the party of one ends.
  update public.party_invites set created_at = now() - interval '3 minutes' where id = v_inv;
  perform set_config('request.jwt.claims', json_build_object('sub', u3, 'role', 'authenticated')::text, true);
  begin
    perform public.answer_party_invite(v_inv, true);
    v_fails := v_fails || 'expired invitation accepted'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'Invitation expired' then v_fails := v_fails || ('expired invitation: ' || v_msg); end if;
  end;
  perform set_config('request.jwt.claims', '', true);
  perform public.party_move_on(v_party);
  if (select status from public.party_invites where id = v_inv) <> 'expired' then v_fails := v_fails || 'old invitation not marked expired'::text; end if;
  if exists (select 1 from public.parties where id = v_party) then v_fails := v_fails || 'party of one not ended'::text; end if;

  -- Offline after 30 seconds without a poll.
  insert into public.parties (leader) values (u1) returning id into v_party;
  insert into public.party_members (user_id, party_id, joined_at, last_seen) values
    (u1, v_party, now() - interval '5 minutes', now()),
    (u2, v_party, now() - interval '4 minutes', now() - interval '40 seconds');
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  v_j := public.my_party(null, null);
  perform set_config('request.jwt.claims', '', true);
  if coalesce((select (m ->> 'online')::boolean from jsonb_array_elements(v_j -> 'party' -> 'members') m
               where m ->> 'public_id' = (select public_id::text from public.profiles where id = u2)), true) then
    v_fails := v_fails || 'unseen 40 seconds: shown online'::text;
  end if;
  if not coalesce((select (m ->> 'online')::boolean from jsonb_array_elements(v_j -> 'party' -> 'members') m where (m ->> 'you')::boolean), false) then
    v_fails := v_fails || 'the caller is not shown online'::text;
  end if;

  -- A party holds 4: a fifth is refused when invited and when accepting an invitation that was already waiting.
  select x.id into u4 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1 offset 3;
  select x.id into u5 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1 offset 4;
  update public.profiles set birth_year = 2000, is_guest = false, multiplayer_banned = false where id in (u4, u5);
  delete from public.guardianships where child_id in (u4, u5);
  update public.user_privacy_settings set visible_to_others = true where user_id in (u4, u5);
  delete from public.player_blocks where user_id in (u4, u5) or blocked_public_id in (select public_id from public.profiles where id in (u1, u2, u3, u4, u5));
  insert into public.friendships (user_a, user_b)
    select least(a, b), greatest(a, b) from (values (u1, u4), (u1, u5), (u2, u4), (u2, u5), (u3, u4), (u3, u5), (u4, u5)) v(a, b) on conflict do nothing;
  delete from public.party_members where user_id in (u1, u2, u3, u4, u5);
  insert into public.parties (leader) values (u1) returning id into v_party;
  insert into public.party_members (user_id, party_id) values (u1, v_party), (u2, v_party), (u3, v_party), (u4, v_party);
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  begin
    perform public.invite_to_party((select public_id from public.profiles where id = u5));
    v_fails := v_fails || 'a fifth player invited'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'This party is full' then v_fails := v_fails || ('inviting a fifth: ' || v_msg); end if;
  end;
  insert into public.party_invites (party_id, from_user, to_user) values (v_party, u1, u5) returning id into v_inv;
  perform set_config('request.jwt.claims', json_build_object('sub', u5, 'role', 'authenticated')::text, true);
  begin
    perform public.answer_party_invite(v_inv, true);
    v_fails := v_fails || 'a fifth player joined'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'This party is full' then v_fails := v_fails || ('a fifth accepting: ' || v_msg); end if;
  end;
  if (select count(*) from public.party_members where party_id = v_party) <> 4 then v_fails := v_fails || 'the party is not 4'::text; end if;

  -- At most 20 invitations a day.
  delete from public.party_members where user_id in (u1, u2, u3, u4, u5);
  delete from public.party_invites where from_user = u1;
  insert into public.party_invites (from_user, to_user, status) select u1, u2, 'expired' from generate_series(1, 20);
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  begin
    perform public.invite_to_party((select public_id from public.profiles where id = u3));
    v_fails := v_fails || 'a 21st invitation today was sent'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'Too many invitations today' then v_fails := v_fails || ('a 21st invitation: ' || v_msg); end if;
  end;
  delete from public.party_invites where from_user = u1;
  begin
    perform public.invite_to_party((select public_id from public.profiles where id = u3));
  exception when others then
    get stacked diagnostics v_msg = message_text;
    v_fails := v_fails || ('a first invitation refused: ' || v_msg);
  end;
  perform set_config('request.jwt.claims', '', true);

  -- A stranger is told only that they aren't friends, whatever else is true of them (hidden, banned, waiting for a parent).
  delete from public.friendships where user_a = least(u1, u5) and user_b = greatest(u1, u5);
  update public.user_privacy_settings set visible_to_others = false where user_id = u5;
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  begin
    perform public.invite_to_party((select public_id from public.profiles where id = u5));
    v_fails := v_fails || 'a hidden stranger was invited'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'Only friends can be invited' then v_fails := v_fails || ('inviting a hidden stranger said: ' || v_msg); end if;
  end;
  perform set_config('request.jwt.claims', '', true);
  update public.user_privacy_settings set visible_to_others = true where user_id = u5;

  -- A blocked player's party lines are gone from the blocker's party (blocking also removes them from it).
  delete from public.party_members where user_id in (u1, u2, u3, u4, u5);
  delete from public.party_invites where from_user in (u1, u2, u3, u4, u5) or to_user in (u1, u2, u3, u4, u5);
  insert into public.parties (leader) values (u1) returning id into v_party;
  insert into public.party_members (user_id, party_id) values (u1, v_party), (u2, v_party), (u3, v_party);
  insert into public.party_lines (party_id, user_id, line) values (v_party, u2, 'ready'), (v_party, u3, 'thanks');
  insert into public.player_blocks (user_id, blocked_public_id) select u1, public_id from public.profiles where id = u2;
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  v_j := public.my_party(null, null);
  perform set_config('request.jwt.claims', '', true);
  if exists (select 1 from jsonb_array_elements(v_j -> 'party' -> 'lines') x where x ->> 'public_id' = (select public_id::text from public.profiles where id = u2)) then
    v_fails := v_fails || 'a blocked player''s party line is still shown'::text;
  end if;
  if not exists (select 1 from jsonb_array_elements(v_j -> 'party' -> 'lines') x where x ->> 'public_id' = (select public_id::text from public.profiles where id = u3)) then
    v_fails := v_fails || ('the other member''s line went too: ' || coalesce(v_j::text, 'null'));
  end if;

  raise exception 'party-ok: ok=% fails=% (rolled back)', cardinality(v_fails) = 0, v_fails;
end $$;
