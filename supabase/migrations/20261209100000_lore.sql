-- Explorer's notebooks (decision #96): one book per place, found at a reading stand; page 1 when found, pages 2 to 5 at
-- 5, 15, 30 and 50 different questions answered right in the book's subjects (Greenhaven: any). Page 3 gives the
-- book's pet charm (reward-only); a finished book is an achievement that unlocks its museum keepsake on My island; all
-- five finished is Lore Keeper. Pages come from content/lore/*.json (npm run gen:lore) in review: an admin publishes
-- each, and no page text reaches a player before it is open and published.

create table public.lore_books (
  id text primary key check (id in ('greenhaven', 'science_island', 'mathematics_mountains', 'technology_city', 'language_kingdom')),
  place text not null unique check (place = id),
  x int not null check (x >= 0),
  y int not null check (y >= 0),
  landmark_kind text not null check (landmark_kind in ('prop', 'npc')),
  landmark text not null check (char_length(landmark) between 1 and 40),
  writer_en text not null check (char_length(writer_en) between 1 and 80),
  writer_ms text not null check (char_length(writer_ms) between 1 and 80),
  title_en text not null check (char_length(title_en) between 1 and 80),
  title_ms text not null check (char_length(title_ms) between 1 and 80),
  pet_item text not null references public.shop_items (id),
  keepsake text not null check (keepsake ~ '^keepsake_[a-z]{1,30}$'),
  achievement text not null,
  sort int not null
);
create table public.lore_pages (
  book text not null references public.lore_books (id) on delete cascade,
  page int not null check (page between 1 and 5),
  title_en text not null check (char_length(title_en) between 1 and 60),
  title_ms text not null check (char_length(title_ms) between 1 and 60),
  text_en text not null check (char_length(text_en) between 1 and 600),
  text_ms text not null check (char_length(text_ms) between 1 and 600),
  -- [{fact, source}]: the fact is the reviewer's note; players see the sources.
  facts jsonb not null check (jsonb_typeof(facts) = 'array' and jsonb_array_length(facts) between 1 and 2),
  licence text not null check (char_length(licence) between 1 and 80),
  status text not null default 'review' check (status in ('review', 'published')),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  primary key (book, page)
);
create table public.lore_finds (
  user_id uuid not null references auth.users (id) on delete cascade,
  book text not null references public.lore_books (id) on delete cascade,
  found_at timestamptz not null default now(),
  primary key (user_id, book)
);
-- Pages a player has opened (reached), so each is reported new once.
create table public.lore_opened (
  user_id uuid not null references auth.users (id) on delete cascade,
  book text not null,
  page int not null,
  opened_at timestamptz not null default now(),
  primary key (user_id, book, page),
  foreign key (book, page) references public.lore_pages (book, page) on delete cascade
);
revoke all on public.lore_books, public.lore_pages, public.lore_finds, public.lore_opened from anon, authenticated;
alter table public.lore_books enable row level security;
alter table public.lore_pages enable row level security;
alter table public.lore_finds enable row level security;
alter table public.lore_opened enable row level security;

-- The pet charms (reward-only: the shop refuses them and /admin can't give them) and the notebook achievements.
insert into public.shop_items (id, slot, rarity, price, sort, reward_only) values
  ('pet_charm_greenhaven', 'pet_hat', 'rare', 1, 460, true),
  ('pet_charm_science', 'pet_neck', 'rare', 1, 470, true),
  ('pet_charm_maths', 'pet_neck', 'rare', 1, 480, true),
  ('pet_charm_tech', 'pet_hat', 'rare', 1, 490, true),
  ('pet_charm_language', 'pet_hat', 'rare', 1, 500, true);
insert into public.achievements (id, category, goal, sort) values
  ('notebook_greenhaven', 'learning', 5, 27),
  ('notebook_science', 'learning', 5, 28),
  ('notebook_maths', 'learning', 5, 29),
  ('notebook_tech', 'learning', 5, 30),
  ('notebook_language', 'learning', 5, 31),
  ('lore_keeper', 'collection', 5, 32);
alter table public.lore_books add foreign key (achievement) references public.achievements (id);

------------------------------------------------------------------------------------------
-- Counting and opening (internal)
------------------------------------------------------------------------------------------
/** Different right answers a page needs: page 1 is the find. */
create or replace function public.lore_threshold(p_page int) returns int
language sql immutable set search_path = '' as $$
  select case p_page when 1 then 0 when 2 then 5 when 3 then 15 when 4 then 30 when 5 then 50 end
$$;

/** Different questions the player has answered right in the book's subjects (a place with no subjects: any). */
create or replace function public.lore_count(p_user uuid, p_book text) returns int
language sql stable security definer set search_path = '' as $$
  with s as (select i.subject_ids from public.lore_books b left join public.islands i on i.id = b.place where b.id = p_book)
  select count(distinct a.question_id)::int
  from public.question_attempts a join public.questions q on q.id = a.question_id
  where a.user_id = p_user and a.correct
    and ((select subject_ids from s) is null or q.subject_id = any (coalesce((select subject_ids from s), '{}'::text[])))
$$;

/** How many of the book's pages the player has earned: none until found. */
create or replace function public.lore_pages_open(p_user uuid, p_book text) returns int
language sql stable security definer set search_path = '' as $$
  select case when not exists (select 1 from public.lore_finds where user_id = p_user and book = p_book) then 0
    else (with c as (select public.lore_count(p_user, p_book) as n)
          select count(*)::int from generate_series(1, 5) g, c where public.lore_threshold(g) <= c.n) end
$$;

/** Records the pages the player has newly reached and gives page 3's pet charm (once). Returns the new 'book:page'. */
create or replace function public.lore_settle(p_user uuid) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  v_new text[];
begin
  with ins as (
    insert into public.lore_opened (user_id, book, page)
    select p_user, pg.book, pg.page
    from public.lore_finds f
    cross join lateral (select public.lore_pages_open(p_user, f.book) as n) o
    join public.lore_pages pg on pg.book = f.book and pg.page <= o.n
    where f.user_id = p_user
    on conflict do nothing
    returning book || ':' || page as k)
  select coalesce(array_agg(k), '{}') into v_new from ins;
  insert into public.player_items (user_id, item_id)
    select p_user, b.pet_item from public.lore_opened o join public.lore_books b on b.id = o.book
    where o.user_id = p_user and o.page = 3
  on conflict do nothing;
  return v_new;
end $$;

------------------------------------------------------------------------------------------
-- Content (gen:lore): a changed page, or a book's changed title or writer (page 1), goes back to review
------------------------------------------------------------------------------------------
create or replace function public.lore_upsert_book(p_id text, p_place text, p_x int, p_y int, p_landmark_kind text, p_landmark text,
  p_writer_en text, p_writer_ms text, p_title_en text, p_title_ms text, p_pet_item text, p_keepsake text, p_achievement text, p_sort int)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_old public.lore_books;
begin
  select * into v_old from public.lore_books where id = p_id;
  insert into public.lore_books (id, place, x, y, landmark_kind, landmark, writer_en, writer_ms, title_en, title_ms, pet_item, keepsake, achievement, sort)
  values (p_id, p_place, p_x, p_y, p_landmark_kind, p_landmark, p_writer_en, p_writer_ms, p_title_en, p_title_ms, p_pet_item, p_keepsake, p_achievement, p_sort)
  on conflict (id) do update set place = excluded.place, x = excluded.x, y = excluded.y, landmark_kind = excluded.landmark_kind,
    landmark = excluded.landmark, writer_en = excluded.writer_en, writer_ms = excluded.writer_ms, title_en = excluded.title_en,
    title_ms = excluded.title_ms, pet_item = excluded.pet_item, keepsake = excluded.keepsake, achievement = excluded.achievement,
    sort = excluded.sort;
  if v_old.id is not null and (v_old.writer_en, v_old.writer_ms, v_old.title_en, v_old.title_ms)
       is distinct from (p_writer_en, p_writer_ms, p_title_en, p_title_ms) then
    update public.lore_pages set status = 'review', reviewed_by = null, reviewed_at = null where book = p_id and page = 1;
  end if;
end $$;

create or replace function public.lore_upsert_page(p_book text, p_page int, p_title_en text, p_title_ms text, p_text_en text, p_text_ms text,
  p_facts jsonb, p_licence text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.lore_pages as lp (book, page, title_en, title_ms, text_en, text_ms, facts, licence)
  values (p_book, p_page, p_title_en, p_title_ms, p_text_en, p_text_ms, p_facts, p_licence)
  on conflict (book, page) do update set
    status = case when (lp.title_en, lp.title_ms, lp.text_en, lp.text_ms, lp.facts, lp.licence)
                       is not distinct from (excluded.title_en, excluded.title_ms, excluded.text_en, excluded.text_ms, excluded.facts, excluded.licence)
                  then lp.status else 'review' end,
    reviewed_by = case when (lp.title_en, lp.title_ms, lp.text_en, lp.text_ms, lp.facts, lp.licence)
                            is not distinct from (excluded.title_en, excluded.title_ms, excluded.text_en, excluded.text_ms, excluded.facts, excluded.licence)
                       then lp.reviewed_by end,
    reviewed_at = case when (lp.title_en, lp.title_ms, lp.text_en, lp.text_ms, lp.facts, lp.licence)
                            is not distinct from (excluded.title_en, excluded.title_ms, excluded.text_en, excluded.text_ms, excluded.facts, excluded.licence)
                       then lp.reviewed_at end,
    title_en = excluded.title_en, title_ms = excluded.title_ms, text_en = excluded.text_en, text_ms = excluded.text_ms,
    facts = excluded.facts, licence = excluded.licence;
end $$;

------------------------------------------------------------------------------------------
-- Players
------------------------------------------------------------------------------------------
/**
 * The player's notebooks. An unfound book says only where it is. A found book lists its pages: open or not, what each
 * needs, the reward pages, which are new in this call, and (only for open, published pages) the title, text and
 * sources in the player's language ('ms' or English). The book's title and writer show once page 1 is published.
 */
create or replace function public.my_lore(p_lang text default 'en') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_ms boolean := p_lang = 'ms';
  v_new text[];
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_new := public.lore_settle(v_uid);
  return jsonb_build_object('books', coalesce((
    select jsonb_agg(
      case when f.user_id is null then jsonb_build_object('id', b.id, 'place', b.place, 'found', false)
      else jsonb_build_object('id', b.id, 'place', b.place, 'found', true, 'count', public.lore_count(v_uid, b.id),
             'pet_item', b.pet_item, 'keepsake', b.keepsake,
             'pages', (select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                  'page', pg.page, 'open', o.page is not null, 'published', pg.status = 'published',
                  'need', public.lore_threshold(pg.page),
                  'reward', case pg.page when 3 then 'pet' when 5 then 'keepsake' end,
                  'new', (b.id || ':' || pg.page) = any (v_new),
                  'title', case when o.page is not null and pg.status = 'published' then case when v_ms then pg.title_ms else pg.title_en end end,
                  'text', case when o.page is not null and pg.status = 'published' then case when v_ms then pg.text_ms else pg.text_en end end,
                  'sources', case when o.page is not null and pg.status = 'published'
                             then (select jsonb_agg(x ->> 'source') from jsonb_array_elements(pg.facts) x) end))
                order by pg.page)
               from public.lore_pages pg
               left join public.lore_opened o on o.user_id = v_uid and o.book = pg.book and o.page = pg.page
               where pg.book = b.id))
           || coalesce((select jsonb_build_object('title', case when v_ms then b.title_ms else b.title_en end,
                                                  'writer', case when v_ms then b.writer_ms else b.writer_en end)
                        from public.lore_pages p1 where p1.book = b.id and p1.page = 1 and p1.status = 'published'), '{}'::jsonb)
      end order by b.sort)
    from public.lore_books b
    left join public.lore_finds f on f.user_id = v_uid and f.book = b.id), '[]'::jsonb));
end $$;

/** Finds the book at this stand (the server can't see where the player stands: a find only gives page 1). */
create or replace function public.find_lore_book(p_place text, p_x int, p_y int, p_lang text default 'en') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_book text;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select id into v_book from public.lore_books where place = p_place and x = p_x and y = p_y;
  if v_book is null then raise exception 'No book here' using errcode = 'P0002'; end if;
  insert into public.lore_finds (user_id, book) values (v_uid, v_book) on conflict do nothing;
  return public.my_lore(p_lang);
end $$;

------------------------------------------------------------------------------------------
-- Review: admins and educators read every page; only admins publish one or send it back to review.
------------------------------------------------------------------------------------------
create or replace function public.admin_lore_pages() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.has_role(array['admin', 'educator']) then raise exception 'Admins only' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'book', b.id, 'place', b.place, 'writer_en', b.writer_en, 'writer_ms', b.writer_ms, 'book_title_en', b.title_en,
      'book_title_ms', b.title_ms, 'page', p.page, 'title_en', p.title_en, 'title_ms', p.title_ms, 'text_en', p.text_en,
      'text_ms', p.text_ms, 'facts', p.facts, 'licence', p.licence, 'status', p.status, 'reviewed_at', p.reviewed_at)
    order by b.sort, p.page)
    from public.lore_pages p join public.lore_books b on b.id = p.book), '[]'::jsonb);
end $$;

create or replace function public.admin_set_lore_page(p_book text, p_page int, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not public.has_role(array['admin']) then raise exception 'Admins only' using errcode = '42501'; end if;
  if p_status is null or p_status not in ('published', 'review') then raise exception 'Unknown status' using errcode = '22023'; end if;
  update public.lore_pages set status = p_status,
    reviewed_by = case when p_status = 'published' then v_uid end,
    reviewed_at = case when p_status = 'published' then now() end
  where book = p_book and page = p_page;
  if not found then raise exception 'No such page' using errcode = 'P0002'; end if;
  insert into public.audit_logs (actor_id, action, target, data)
    values (v_uid, case when p_status = 'published' then 'lore.page_published' else 'lore.page_review' end, p_book, jsonb_build_object('page', p_page));
end $$;

------------------------------------------------------------------------------------------
-- achievement_progress (from 20261208100200_coop.sql): adds the five notebooks and Lore Keeper
------------------------------------------------------------------------------------------
create or replace function public.achievement_progress(p_user uuid) returns table (id text, progress int)
language sql stable security definer set search_path = '' as $$
  with done as (select quest_id from public.story_progress where user_id = p_user and completed_at is not null),
       wins as (select monster_id from public.encounters where user_id = p_user and status = 'won'),
       mastered as (select subject_id from public.topic_mastery
                    where user_id = p_user and mastery >= 0.85 and attempts >= 6 and strength_days >= 7)
  select 'first_adventure', (select count(*) from done where quest_id = 'gh_arrival')::int
  union all select 'chapter_one', (select count(*) from done where quest_id = 'gh_voyage')::int
  union all select 'island_explorer', (select count(*) from unnest(array['greenhaven', 'science_island', 'mathematics_mountains', 'technology_city', 'language_kingdom']) p
                                       where exists (select 1 from wins w where w.monster_id = any (public.story_monsters(p))))::int
  union all select 'forest_guardian', (select count(*) from done where quest_id = 'sc_rafflesia')::int
  union all select 'first_answers', (select count(*) from public.question_attempts where user_id = p_user and correct)::int
  union all select 'bookworm', (select count(*) from public.lesson_rewards where user_id = p_user)::int
  union all select 'code_master', (select (count(*) > 0 and count(*) = count(r.lesson_id))::int
                                   from public.lessons l left join public.lesson_rewards r on r.lesson_id = l.id and r.user_id = p_user
                                   where l.course_id = 'python-basics' and l.status <> 'rejected')
  union all select 'math_genius', (select count(*) from mastered where subject_id = 'mathematics')::int
  union all select 'perfect_scholar', (select count(*) from mastered)::int
  union all select 'week_streak', coalesce((public.streak_from_days(
              array(select day from public.learning_days where user_id = p_user),
              coalesce((select max(day) from public.learning_days where user_id = p_user), current_date)) ->> 'best')::int, 0)
  union all select 'monster_hunter', (select count(*) from wins)::int
  union all select 'monster_master', (select count(*) from wins)::int
  union all select 'boss_slayer', (select count(*) from public.boss_runs where user_id = p_user and status = 'won')::int
  union all select 'all_bosses', (select count(distinct boss_id) from public.boss_runs where user_id = p_user and status = 'won')::int
  union all select 'pet_master', (select count(*) from public.player_pets where user_id = p_user and stage = 'adult')::int
  union all select 'collector', (select count(*) from public.player_items where user_id = p_user)::int
  union all select 'island_builder', (select count(*) from public.island_items where user_id = p_user)::int
  union all select 'team_player', (select count(distinct (place, project)) from public.camp_contributions where user_id = p_user)::int
  union all select 'festival_friend', (select count(*) from public.player_items i join public.shop_items s on s.id = i.item_id
                                       where i.user_id = p_user and s.festival_kind is not null)::int
  union all select 'maths_explorer', public.field_topics_improving(p_user, 'mathematics_mountains')
  union all select 'science_explorer', public.field_topics_improving(p_user, 'science_island')
  union all select 'tech_explorer', public.field_topics_improving(p_user, 'technology_city')
  union all select 'language_explorer', public.field_topics_improving(p_user, 'language_kingdom')
  union all select 'treasure_hunter', (select count(*) from public.player_chests where user_id = p_user)::int
  union all select 'treasure_seeker', (select count(*) from public.event_rewards r join public.events e on e.id = r.event_id
                                       where r.user_id = p_user and e.kind = 'expedition')::int
  union all select 'better_together', (select count(*) from public.boss_runs where user_id = p_user and coop_fight is not null and status = 'won')::int
  union all select 'notebook_greenhaven', public.lore_pages_open(p_user, 'greenhaven')
  union all select 'notebook_science', public.lore_pages_open(p_user, 'science_island')
  union all select 'notebook_maths', public.lore_pages_open(p_user, 'mathematics_mountains')
  union all select 'notebook_tech', public.lore_pages_open(p_user, 'technology_city')
  union all select 'notebook_language', public.lore_pages_open(p_user, 'language_kingdom')
  union all select 'lore_keeper', (select count(*) from public.lore_books b where public.lore_pages_open(p_user, b.id) = 5)::int
$$;

revoke execute on function public.lore_threshold(int), public.lore_count(uuid, text), public.lore_pages_open(uuid, text),
  public.lore_settle(uuid), public.lore_upsert_book(text, text, int, int, text, text, text, text, text, text, text, text, text, int),
  public.lore_upsert_page(text, int, text, text, text, text, jsonb, text) from public, anon, authenticated;
revoke execute on function public.my_lore(text), public.find_lore_book(text, int, int, text), public.admin_lore_pages(),
  public.admin_set_lore_page(text, int, text) from public, anon;
grant execute on function public.my_lore(text), public.find_lore_book(text, int, int, text), public.admin_lore_pages(),
  public.admin_set_lore_page(text, int, text) to authenticated;
