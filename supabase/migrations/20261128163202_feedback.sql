-- "Send feedback" for the beta (decision #58): players send a category, an optional 1–5 rating, a preset phrase and
-- (13 and over) a short note; the screen, device and app version are attached by the game. Only admins and
-- moderators read it, without the sender's identity (just the age band). Nobody reads or writes the table directly.
create table public.feedback (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete cascade, -- for the rate limit only; never shown
  category text not null check (category in ('bug', 'idea', 'like', 'other')),
  rating smallint check (rating between 1 and 5),
  preset text check (preset ~ '^f(0[1-9]|1[0-2])$'),
  body text check (char_length(body) <= 500),
  screen text check (char_length(screen) <= 80),
  device text check (char_length(device) <= 160),
  app_version text check (char_length(app_version) <= 40),
  age_band text not null,
  status text not null default 'new' check (status in ('new', 'done')),
  created_at timestamptz not null default now()
);
create index feedback_new on public.feedback (created_at desc) where status = 'new';
create index feedback_user_recent on public.feedback (user_id, created_at desc);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

create or replace function public.send_feedback(p_category text, p_rating int, p_preset text, p_body text, p_screen text, p_device text, p_version text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_band text;
  v_body text := nullif(btrim(coalesce(p_body, '')), '');
  v_id bigint;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if p_category is null or p_category <> all (array['bug', 'idea', 'like', 'other']) then raise exception 'Unknown category' using errcode = '22023'; end if;
  if p_rating is not null and p_rating not between 1 and 5 then raise exception 'Rating must be 1 to 5' using errcode = '22023'; end if;
  if p_preset is not null and p_preset !~ '^f(0[1-9]|1[0-2])$' then raise exception 'Unknown preset' using errcode = '22023'; end if;
  if p_rating is null and p_preset is null and v_body is null then raise exception 'Empty feedback' using errcode = '22023'; end if;
  v_band := public.age_band_for((select birth_year from public.profiles where id = v_uid));
  if v_body is not null then
    -- Like the camp boards: under-13s (and players with no age) choose presets, and never type.
    if v_band not in ('teen', 'adult') then raise exception 'Preset choices only' using errcode = '42501'; end if;
    if char_length(v_body) > 500 then raise exception 'Too long' using errcode = '22023'; end if;
    -- No contact details: feedback is not a way to reach anyone.
    if exists (select 1 from regexp_matches(v_body, '[0-9][^[:alpha:]]*[0-9]', 'g') m
               where length(regexp_replace(m[1], '[^0-9]', '', 'g')) >= 7) then raise exception 'Not allowed: phone' using errcode = '22023'; end if;
    if v_body ~* '[^\s@]+\s*@\s*[^\s@]+\s*\.\s*[a-z]{2,}' then raise exception 'Not allowed: email' using errcode = '22023'; end if;
  end if;
  perform pg_advisory_xact_lock(hashtext('feedback:' || v_uid::text));
  if (select count(*) from public.feedback where user_id = v_uid and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many' using errcode = 'P0001';
  end if;
  insert into public.feedback (user_id, category, rating, preset, body, screen, device, app_version, age_band)
  values (v_uid, p_category, p_rating, p_preset, v_body, left(p_screen, 80), left(p_device, 160), left(p_version, 40), v_band)
  returning id into v_id;
  return jsonb_build_object('id', v_id);
end $$;

-- New feedback, newest first, for admins and moderators. No user id or name: the age band is enough context.
create or replace function public.feedback_inbox() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_role(array['admin', 'moderator']) then raise exception 'Not allowed' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'category', f.category, 'rating', f.rating, 'preset', f.preset,
    'body', f.body, 'screen', f.screen, 'device', f.device, 'app_version', f.app_version, 'age_band', f.age_band,
    'status', f.status, 'created_at', f.created_at) order by f.created_at desc), '[]'::jsonb)
    from (select * from public.feedback where status = 'new' order by created_at desc limit 200) f);
end $$;

create or replace function public.close_feedback(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role(array['admin', 'moderator']) then raise exception 'Not allowed' using errcode = '42501'; end if;
  update public.feedback set status = 'done' where id = p_id;
end $$;

revoke execute on function public.send_feedback(text, int, text, text, text, text, text), public.feedback_inbox(), public.close_feedback(bigint) from public, anon;
grant execute on function public.send_feedback(text, int, text, text, text, text, text), public.feedback_inbox(), public.close_feedback(bigint) to authenticated;
