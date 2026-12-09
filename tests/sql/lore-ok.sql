-- Run: npx supabase db query --remote --yes -f tests/sql/lore-ok.sql → the run ends with the error
-- "lore-ok: ok=true fails={}". The block always raises at the end, so every row it writes is rolled back.
-- Explorer's notebooks (decision #96): a book is found at its stand; pages 2 to 5 open at 5, 15, 30 and 50 different
-- questions answered right in the book's subjects (Greenhaven: any); page 3 gives the pet charm once; a finished book
-- is an achievement; text is sent only for open, published pages; a changed page goes back to review. The newest test
-- account plays (its answers and finds are replaced for the check, then rolled back); an admin publishes.
do $$
declare
  u1 uuid;
  v_admin uuid;
  v_fails text[] := '{}';
  v_t text;
  v_msg text;
  v_r jsonb;
  v_book jsonb;
  v_q text[];
  v_m text[];
  i int;
  p int;
begin
  select x.id into u1 from auth.users x where x.raw_user_meta_data ->> 'test' = 'true' order by x.created_at desc limit 1;
  select r.user_id into v_admin from public.admin_roles r where r.role = 'admin' limit 1;
  delete from public.question_attempts where user_id = u1;

  -- Players can't read or write the lore tables; the helpers aren't theirs to call.
  foreach v_t in array array['lore_books', 'lore_pages', 'lore_finds', 'lore_opened'] loop
    if to_regclass('public.' || v_t) is null then
      v_fails := v_fails || (v_t || ' missing');
    elsif has_table_privilege('authenticated', 'public.' || v_t, 'SELECT') or has_table_privilege('anon', 'public.' || v_t, 'SELECT')
       or has_table_privilege('authenticated', 'public.' || v_t, 'INSERT') or has_table_privilege('authenticated', 'public.' || v_t, 'UPDATE') then
      v_fails := v_fails || (v_t || ' open to players');
    end if;
  end loop;
  if to_regprocedure('public.lore_upsert_book(text, text, int, int, text, text, text, text, text, text, text, text, text, int)') is null
     or to_regprocedure('public.lore_upsert_page(text, int, text, text, text, text, jsonb, text)') is null then
    raise exception 'lore-ok: ok=false fails=% (rolled back)', v_fails || 'lore helpers missing'::text;
  end if;
  if has_function_privilege('authenticated', 'public.lore_settle(uuid)', 'execute')
     or has_function_privilege('authenticated', 'public.lore_count(uuid, text)', 'execute')
     or has_function_privilege('authenticated', 'public.lore_pages_open(uuid, text)', 'execute')
     or has_function_privilege('authenticated', 'public.lore_upsert_page(text, int, text, text, text, text, jsonb, text)', 'execute') then
    v_fails := v_fails || 'lore helpers callable by players'::text;
  end if;

  -- Two books for the check (any real ones are replaced, then rolled back), every page in review.
  perform public.lore_upsert_book('greenhaven', 'greenhaven', 20, 20, 'prop', 'well', 'Pak Test', 'Pak Ujian', 'GH book', 'Buku GH',
                                  'pet_charm_greenhaven', 'keepsake_greenhaven', 'notebook_greenhaven', 1);
  perform public.lore_upsert_book('science_island', 'science_island', 10, 10, 'npc', 'scientist', 'Dr Test', 'Dr Ujian', 'Sci book', 'Buku Sains',
                                  'pet_charm_science', 'keepsake_science', 'notebook_science', 2);
  for p in 1..5 loop
    perform public.lore_upsert_page('greenhaven', p, 'GH ' || p, 'GH ms ' || p, 'Greenhaven page ' || p, 'Halaman GH ' || p,
                                    '[{"fact": "f", "source": "s"}]', 'CC BY 4.0');
    perform public.lore_upsert_page('science_island', p, 'Sci ' || p, 'Sains ' || p, 'Science page ' || p, 'Halaman sains ' || p,
                                    '[{"fact": "f", "source": "s"}]', 'CC BY 4.0');
  end loop;
  update public.lore_pages set status = 'review' where book in ('greenhaven', 'science_island');
  delete from public.lore_finds where user_id = u1;
  delete from public.lore_opened where user_id = u1;
  delete from public.player_items where user_id = u1 and item_id like 'pet_charm_%';

  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  v_r := public.my_lore('en');
  v_book := (select b from jsonb_array_elements(v_r -> 'books') b where b ->> 'id' = 'science_island');
  if v_book is null or (v_book ->> 'found')::boolean then v_fails := v_fails || 'an unfound book: missing or found'::text; end if;
  if v_book ?| array['title', 'writer', 'count', 'pages'] then v_fails := v_fails || ('an unfound book says too much: ' || v_book::text); end if;

  -- Finding: only at the stand.
  begin
    perform public.find_lore_book('science_island', 11, 10, 'en');
    v_fails := v_fails || 'found at the wrong tile'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'No book here' then v_fails := v_fails || ('wrong tile: ' || v_msg); end if;
  end;
  v_r := public.find_lore_book('science_island', 10, 10, 'en');
  v_book := (select b from jsonb_array_elements(v_r -> 'books') b where b ->> 'id' = 'science_island');
  if not (v_book ->> 'found')::boolean then v_fails := v_fails || 'not found at the stand'::text; end if;
  if not (v_book -> 'pages' -> 0 ->> 'open')::boolean or not (v_book -> 'pages' -> 0 ->> 'new')::boolean then
    v_fails := v_fails || ('page 1 not open and new: ' || (v_book -> 'pages' -> 0)::text);
  end if;
  if (v_book -> 'pages' -> 1 ->> 'need')::int <> 5 or (v_book -> 'pages' -> 1 ->> 'open')::boolean then
    v_fails := v_fails || ('page 2: ' || (v_book -> 'pages' -> 1)::text);
  end if;
  if exists (select 1 from jsonb_array_elements(v_book -> 'pages') x where x ? 'text') or v_book ? 'title' then
    v_fails := v_fails || 'text sent while in review'::text;
  end if;

  -- Learning: different science questions right count; a repeat, a wrong answer and maths answers don't.
  select array_agg(id order by id) into v_q from (select id from public.questions
    where subject_id = any (coalesce((select subject_ids from public.islands where id = 'science_island'), '{}')) order by id limit 50) s;
  select array_agg(id order by id) into v_m from (select id from public.questions
    where subject_id = any (coalesce((select subject_ids from public.islands where id = 'mathematics_mountains'), '{}')) order by id limit 3) s;
  if cardinality(v_q) < 50 then raise exception 'lore-ok: ok=false fails=% (rolled back)', v_fails || 'fewer than 50 science questions'::text; end if;
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded)
    select u1, v_q[n], true, 0, 0 from generate_series(1, 4) n;
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded) values
    (u1, v_q[1], true, 0, 0), (u1, v_q[1], true, 0, 0), (u1, v_q[5], false, 0, 0);
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded) select u1, x, true, 0, 0 from unnest(v_m) x;
  v_book := (select b from jsonb_array_elements(public.my_lore('en') -> 'books') b where b ->> 'id' = 'science_island');
  if (v_book ->> 'count')::int <> 4 or (v_book -> 'pages' -> 1 ->> 'open')::boolean then v_fails := v_fails || ('4 different right: ' || v_book::text); end if;
  if (v_book -> 'pages' -> 0 ->> 'new')::boolean then v_fails := v_fails || 'page 1 reported new twice'::text; end if;
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded) values (u1, v_q[5], true, 0, 0);
  v_book := (select b from jsonb_array_elements(public.my_lore('en') -> 'books') b where b ->> 'id' = 'science_island');
  if not (v_book -> 'pages' -> 1 ->> 'open')::boolean or not (v_book -> 'pages' -> 1 ->> 'new')::boolean then v_fails := v_fails || ('5 different right: ' || v_book::text); end if;
  if public.lore_count(u1, 'greenhaven') <> 8 then v_fails := v_fails || ('Greenhaven counts every subject: ' || public.lore_count(u1, 'greenhaven')); end if;

  -- 15 → page 3 and the pet charm, once; 50 → the book is finished (its achievement), and Lore Keeper counts it.
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded)
    select u1, v_q[n], true, 0, 0 from generate_series(6, 15) n;
  v_book := (select b from jsonb_array_elements(public.my_lore('en') -> 'books') b where b ->> 'id' = 'science_island');
  if not (v_book -> 'pages' -> 2 ->> 'new')::boolean or v_book -> 'pages' -> 2 ->> 'reward' <> 'pet' then v_fails := v_fails || ('page 3: ' || (v_book -> 'pages' -> 2)::text); end if;
  v_book := (select b from jsonb_array_elements(public.my_lore('en') -> 'books') b where b ->> 'id' = 'science_island');
  if (v_book -> 'pages' -> 2 ->> 'new')::boolean then v_fails := v_fails || 'page 3 reported new twice'::text; end if;
  if (select count(*) from public.player_items where user_id = u1 and item_id = 'pet_charm_science') <> 1 then v_fails := v_fails || 'the pet charm is not owned once'::text; end if;
  if exists (select 1 from public.player_items where user_id = u1 and item_id = 'pet_charm_greenhaven') then v_fails := v_fails || 'an unfound book gave its charm'::text; end if;
  insert into public.question_attempts (user_id, question_id, correct, xp_awarded, gold_awarded)
    select u1, v_q[n], true, 0, 0 from generate_series(16, 50) n;
  perform public.my_lore('en');
  if (select progress from public.achievement_progress(u1) where id = 'notebook_science') <> 5 then v_fails := v_fails || 'a finished book is not 5 pages'::text; end if;
  if (select progress from public.achievement_progress(u1) where id = 'notebook_greenhaven') <> 0 then v_fails := v_fails || 'an unfound book counts pages'::text; end if;
  if (select progress from public.achievement_progress(u1) where id = 'lore_keeper') <> 1 then v_fails := v_fails || 'Lore Keeper does not count the finished book'::text; end if;
  begin
    perform public.buy_item('pet_charm_maths');
    v_fails := v_fails || 'a pet charm was sold'::text;
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'This item is a reward' then v_fails := v_fails || ('buying a charm: ' || v_msg); end if;
  end;
  begin
    perform public.admin_set_lore_page('science_island', 1, 'published');
    v_fails := v_fails || 'a player published a page'::text;
  exception when others then null;
  end;

  -- Publishing (an admin): the text reaches the player in their language; back to review hides it again.
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  perform public.admin_set_lore_page('science_island', 1, 'published');
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  v_book := (select b from jsonb_array_elements(public.my_lore('ms') -> 'books') b where b ->> 'id' = 'science_island');
  if v_book -> 'pages' -> 0 ->> 'text' is distinct from 'Halaman sains 1' or v_book ->> 'title' is distinct from 'Buku Sains'
     or v_book ->> 'writer' is distinct from 'Dr Ujian' then
    v_fails := v_fails || ('published page 1 in Malay: ' || v_book::text);
  end if;
  if (v_book -> 'pages' -> 1) ? 'text' then v_fails := v_fails || 'page 2 in review sent its text'::text; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  perform public.admin_set_lore_page('science_island', 1, 'review');
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  v_book := (select b from jsonb_array_elements(public.my_lore('en') -> 'books') b where b ->> 'id' = 'science_island');
  if (v_book -> 'pages' -> 0) ? 'text' or v_book ? 'title' then v_fails := v_fails || 'a page back in review still sent its text'::text; end if;
  perform set_config('request.jwt.claims', '', true);

  -- A changed page goes back to review; an unchanged one stays published.
  update public.lore_pages set status = 'published' where book = 'science_island' and page in (2, 3);
  perform public.lore_upsert_page('science_island', 2, 'Sci 2', 'Sains 2', 'Science page 2', 'Halaman sains 2', '[{"fact": "f", "source": "s"}]', 'CC BY 4.0');
  perform public.lore_upsert_page('science_island', 3, 'Sci 3', 'Sains 3', 'Science page 3, changed', 'Halaman sains 3', '[{"fact": "f", "source": "s"}]', 'CC BY 4.0');
  if (select status from public.lore_pages where book = 'science_island' and page = 2) <> 'published' then v_fails := v_fails || 'an unchanged page lost its review'::text; end if;
  if (select status from public.lore_pages where book = 'science_island' and page = 3) <> 'review' then v_fails := v_fails || 'a changed page stayed published'::text; end if;
  update public.lore_pages set status = 'published' where book = 'science_island' and page = 1;
  perform public.lore_upsert_book('science_island', 'science_island', 10, 10, 'npc', 'scientist', 'Dr Changed', 'Dr Ujian', 'Sci book', 'Buku Sains',
                                  'pet_charm_science', 'keepsake_science', 'notebook_science', 2);
  if (select status from public.lore_pages where book = 'science_island' and page = 1) <> 'review' then v_fails := v_fails || 'a changed writer kept page 1 published'::text; end if;

  raise exception 'lore-ok: ok=% fails=% (rolled back)', cardinality(v_fails) = 0, v_fails;
end $$;
