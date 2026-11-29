-- Visiting other players' islands (decision #67), safe by design:
-- * closed until the owner opens it, and only if the owner could be seen in multiplayer anyway (visibility_reason:
--   so an under-13 needs a linked parent who hasn't hidden them);
-- * found only by a 6-character code the owner shares (no browsing strangers' islands);
-- * read-only: visitors see the items and leave one ready-made compliment a day; nobody can change another's island;
-- * blocks work both ways, and look like a closed island; the owner sees compliment counts, never who sent them.

create table public.island_visit_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  open boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.island_compliments (
  id bigint generated always as identity primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  visitor_id uuid not null references auth.users (id) on delete cascade,
  phrase text not null check (phrase ~ '^c0[1-8]$'),
  day date not null default current_date,
  created_at timestamptz not null default now(),
  unique (owner_id, visitor_id, day)
);
create index island_compliments_owner on public.island_compliments (owner_id, created_at desc);

-- Functions only: no direct reads or writes for anyone.
revoke all on public.island_visit_settings, public.island_compliments from anon, authenticated;
alter table public.island_visit_settings enable row level security;
alter table public.island_compliments enable row level security;

/** The player's own island code (made on first ask; letters and digits that can't be misread) and whether it's open. */
create or replace function public.island_code() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_row public.island_visit_settings;
  v_alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select * into v_row from public.island_visit_settings where user_id = v_uid;
  while not found loop
    insert into public.island_visit_settings (user_id, code)
    values (v_uid, (select string_agg(substr(v_alphabet, 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 6)))
    on conflict do nothing
    returning * into v_row;
  end loop;
  return jsonb_build_object('code', v_row.code, 'open', v_row.open);
end $$;

/** Why this player may not take part in visits (the multiplayer rule), as a message; null when they may. */
create or replace function public.visit_refusal(p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case public.visibility_reason(p_user)
    when 'awaiting_parent' then 'Ask a parent to link their account first'
    when 'parent' then 'A parent has turned this off'
    when 'banned' then 'Visits are not available'
    when 'off' then 'Turn on "Others can see me" in settings first'
  end
$$;

create or replace function public.set_island_visits(p_open boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_why text;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if p_open then
    v_why := public.visit_refusal(v_uid);
    if v_why is not null then raise exception '%', v_why using errcode = 'P0001'; end if;
  end if;
  perform public.island_code();
  update public.island_visit_settings set open = coalesce(p_open, false), updated_at = now() where user_id = v_uid;
  return public.island_code();
end $$;

/** The island behind a code, if this player may visit it now; raises the reason otherwise. */
create or replace function public.island_visit_owner(p_code text) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_row public.island_visit_settings;
  v_why text;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  select * into v_row from public.island_visit_settings where code = upper(btrim(coalesce(p_code, '')));
  if not found then raise exception 'No island with that code' using errcode = 'P0002'; end if;
  if v_row.user_id = v_uid then return v_uid; end if;
  v_why := public.visit_refusal(v_uid);
  if v_why is not null then raise exception '%', v_why using errcode = 'P0001'; end if;
  if not v_row.open or public.visibility_reason(v_row.user_id) is not null
     or exists (select 1 from public.player_blocks b join public.profiles p on p.public_id = b.blocked_public_id
                where (b.user_id = v_row.user_id and p.id = v_uid) or (b.user_id = v_uid and p.id = v_row.user_id)) then
    raise exception 'This island is closed to visitors' using errcode = 'P0001';
  end if;
  return v_row.user_id;
end $$;

/** What a visitor sees: the owner's hero name and the island's items. Read-only. */
create or replace function public.visit_island(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_owner uuid := public.island_visit_owner(p_code);
begin
  return jsonb_build_object(
    'name', (select name from public.characters where user_id = v_owner),
    'items', coalesce((select jsonb_agg(public.island_item_json(i) order by i.id) from public.island_items i where i.user_id = v_owner), '[]'::jsonb));
end $$;

/** One ready-made compliment (c01..c08) per visitor, per island, per day. */
create or replace function public.compliment_island(p_code text, p_phrase text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid := public.island_visit_owner(p_code);
begin
  if v_owner = v_uid then raise exception 'You can''t compliment your own island' using errcode = 'P0001'; end if;
  if coalesce(p_phrase, '') !~ '^c0[1-8]$' then raise exception 'Unknown compliment' using errcode = '22023'; end if;
  insert into public.island_compliments (owner_id, visitor_id, phrase) values (v_owner, v_uid, p_phrase)
  on conflict (owner_id, visitor_id, day) do nothing;
  if not found then raise exception 'Already complimented today' using errcode = 'P0001'; end if;
end $$;

/** The owner's visitor board: how many of each compliment in the last 30 days, never who sent them. */
create or replace function public.my_island_compliments() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('phrase', phrase, 'count', n) order by phrase), '[]'::jsonb)
  from (select phrase, count(*)::int as n from public.island_compliments
        where owner_id = auth.uid() and created_at > now() - interval '30 days' group by phrase) x
$$;

revoke execute on function public.island_code(), public.set_island_visits(boolean), public.visit_island(text),
  public.compliment_island(text, text), public.my_island_compliments(), public.visit_refusal(uuid), public.island_visit_owner(text)
  from public, anon;
revoke execute on function public.visit_refusal(uuid), public.island_visit_owner(text) from authenticated;
grant execute on function public.island_code(), public.set_island_visits(boolean), public.visit_island(text),
  public.compliment_island(text, text), public.my_island_compliments() to authenticated;
