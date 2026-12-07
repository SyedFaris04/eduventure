-- Review fixes for the event system (decision #93):
-- - my_events takes the app's language: nothing stores a player's language on the server (the app keeps it on the
--   device), so the Malay names and descriptions never showed;
-- - a live event a player has played in stays on their hub after they stop being able to take part.

drop function public.my_events();

-- The Event Hub: live and upcoming events this player can take part in (festivals too), and their own past
-- challenges (most recent 10). Names and descriptions in Malay when the app asks for 'ms', else English. A live
-- event the player has already played in stays listed even if they can no longer take part (levelled past it, or a
-- birthday moved their age group): their progress and Claim stay in view. Counting still needs eligibility.
create function public.my_events(p_lang text default 'en') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_ms boolean;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_ms := p_lang = 'ms';
  return jsonb_build_object(
    'live', coalesce((select jsonb_agg(x.j order by x.starts_at) from (
        select public.event_for_player(v_uid, e, v_ms) j, e.starts_at from public.events e
        where (public.event_eligible(v_uid, e) or exists (select 1 from public.event_contributions c where c.event_id = e.id and c.user_id = v_uid))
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
                 else public.event_for_player(v_uid, e, v_ms) end j, e.starts_at
        from public.events e
        where public.event_status(e) = 'upcoming'
          and not exists (select 1 from public.festival_previews p where p.user_id = v_uid and p.festival_id = e.id)
          and (e.kind = 'festival' or public.event_eligible(v_uid, e))
        order by e.starts_at limit 3) x), '[]'::jsonb),
    'past', coalesce((select jsonb_agg(x.j order by x.ended desc) from (
        select public.event_for_player(v_uid, e, v_ms) j, least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) ended
        from public.events e
        where e.kind = 'challenge' and public.event_status(e) = 'ended'
          and not exists (select 1 from public.festival_previews p where p.user_id = v_uid and p.festival_id = e.id)
          and exists (select 1 from public.event_contributions c where c.event_id = e.id and c.user_id = v_uid)
        order by 2 desc limit 10) x), '[]'::jsonb));
end $$;

revoke execute on function public.my_events(text) from public, anon;
grant execute on function public.my_events(text) to authenticated;
