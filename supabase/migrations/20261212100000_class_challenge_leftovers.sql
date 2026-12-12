-- Phase 8 leftovers (decision #97):
-- 1. A finished class challenge the player can no longer claim, because the class was archived or they left it, now
--    says why: event_for_player adds 'left_class'.
-- 2. The counting no longer looks through every event ever made on each right answer:
--    - a class challenge wakes it only for its own class's members (events_on_for);
--    - event_count looks only at events running now or previewed;
--    - an index on ends_at finds the few that haven't ended.
-- Re-creates events_on_for (20261209120000_class_challenges.sql), event_count (20261207100200_event_play.sql) and
-- event_for_player (20261209120200_class_challenge_fixes.sql); create or replace keeps their grants.

create index events_ends_at on public.events (ends_at);

create or replace function public.events_on_for(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.events e where e.published_at is not null and e.ended_early_at is null
                   and e.starts_at <= now() and now() < e.ends_at
                   and (e.kind = 'challenge'
                        -- A class challenge wakes the counting only for its own class's current members.
                        or (e.kind = 'class' and exists (select 1 from public.class_members m join public.classes c on c.id = m.class_id
                                                         where m.class_id = e.class_id and m.student_id = p_user and c.archived_at is null))))
      or exists (select 1 from public.festival_previews p join public.events e on e.id = p.festival_id
                 where p.user_id = p_user and e.kind = 'challenge')
$$;

-- One action, counted for every matching goal of every challenge on for this player. A source counts once per goal.
create or replace function public.event_count(p_user uuid, p_kind text, p_subject text, p_topic text, p_island text, p_source text)
returns void
language sql security definer set search_path = '' as $$
  insert into public.event_contributions (event_id, user_id, idx, source)
  select o.event_id, p_user, o.idx, p_source
  from public.events e join public.event_objectives o on o.event_id = e.id
  where e.id in (
          -- Only events running now (events_ends_at finds the few not yet ended) or previewed by this player.
          select x.id from public.events x where x.ends_at > now() and x.starts_at <= now()
          union all
          select p.festival_id from public.festival_previews p where p.user_id = p_user)
    and o.kind = p_kind
    and (o.subject_id is null or o.subject_id = p_subject)
    and (o.topic is null or o.topic = p_topic)
    and (o.island_id is null or o.island_id = p_island)
    and (public.event_status(e) = 'live'
         or exists (select 1 from public.festival_previews p where p.user_id = p_user and p.festival_id = e.id))
    and public.event_eligible(p_user, e)
  on conflict do nothing
$$;

create or replace function public.event_for_player(p_user uuid, e public.events, p_ms boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  with goals as (
    select o.idx, o.kind, o.subject_id, o.topic, o.island_id, o.target, o.shared,
           -- A class goal (shared) counts the whole class's right answers; the player's own count is "mine".
           case when o.shared then (select count(*) from public.event_contributions c where c.event_id = e.id and c.idx = o.idx)::int
                else (select count(*) from public.event_contributions c where c.event_id = e.id and c.user_id = p_user and c.idx = o.idx)::int end as progress,
           (select count(*) from public.event_contributions c where c.event_id = e.id and c.user_id = p_user and c.idx = o.idx)::int as mine,
           case when o.shared then (select count(distinct c.user_id) from public.event_contributions c where c.event_id = e.id and c.idx = o.idx)::int end as helpers
    from public.event_objectives o where o.event_id = e.id
  ), state as (
    -- A class goal pays a student only with at least 3 of their own right answers towards it.
    select coalesce(bool_and(g.progress >= g.target and (not g.shared or g.mine >= 3)), false) as complete,
           exists (select 1 from public.event_rewards r where r.event_id = e.id and r.user_id = p_user) as claimed,
           exists (select 1 from public.festival_previews p where p.user_id = p_user and p.festival_id = e.id) as preview,
           -- One class challenge reward a week: when the last one's week ends.
           case when e.kind = 'class' then (select max(r.claimed_at) + interval '7 days' from public.event_rewards r join public.events x on x.id = r.event_id
                                            where r.user_id = p_user and x.kind = 'class' and r.event_id <> e.id) end as cap_until
    from goals g
  ), state2 as (
    select s.*, (date_trunc('day', s.cap_until at time zone 'Asia/Kuala_Lumpur') + interval '1 day') at time zone 'Asia/Kuala_Lumpur' as cap_day
    from state s
  )
  select jsonb_build_object(
    'id', e.id, 'kind', case when e.kind = 'class' then 'class' else 'challenge' end,
    'class_name', case when e.kind = 'class' then (select c.name from public.classes c where c.id = e.class_id) end,
    'name', case when p_ms then e.name_ms else e.name_en end,
    'description', case when p_ms then e.description_ms else e.description_en end,
    'starts_at', e.starts_at, 'ends_at', least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)),
    'status', case when s.preview then 'live' else public.event_status(e) end,
    'objectives', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('idx', g.idx, 'kind', g.kind, 'subject', g.subject_id, 'topic', g.topic,
        'island', g.island_id, 'target', g.target, 'progress', least(g.progress, g.target),
        'shared', case when g.shared then true end, 'mine', case when e.kind = 'class' then g.mine end, 'helpers', g.helpers)) order by g.idx) from goals g), '[]'::jsonb),
    'reward', jsonb_build_object('xp', e.reward_xp, 'gold', e.reward_gold, 'item', e.reward_item),
    'complete', s.complete, 'claimed', s.claimed,
    'can_claim', s.complete and not s.claimed and e.published_at is not null
                 and now() < least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) + interval '7 days'
                 and (e.kind <> 'class' or (public.event_eligible(p_user, e) and (s.cap_until is null or s.cap_until <= now()))),
    -- Only for a finished, unclaimed card, and only if the cap lifts (rounded up to the next Malaysian day) before the
    -- claim window closes; otherwise this week's class reward is had.
    'claim_after', case when s.complete and not s.claimed and s.cap_until > now()
                         and s.cap_day < least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) + interval '7 days' then s.cap_day end,
    'capped_out', s.complete and not s.claimed and s.cap_until > now()
                  and s.cap_day >= least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) + interval '7 days',
    -- A finished class challenge the player can no longer claim because the class was archived or they left it: the
    -- card says why (only while the claim window is open, as for any other reward).
    'left_class', e.kind = 'class' and s.complete and not s.claimed
                  and now() < least(e.ends_at, coalesce(e.ended_early_at, e.ends_at)) + interval '7 days'
                  and not public.event_eligible(p_user, e),
    'preview', s.preview)
  from state2 s
$$;
