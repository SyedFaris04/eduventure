-- A teacher deleting their account (or class) takes the class's challenges with it. Once a student had claimed a
-- reward, that delete was blocked: event_rewards.event_id was the only key on events without "on delete cascade".
-- The claim rows go with the event; the XP and gold already paid stay (player_xp and wallets do not reference events).
alter table public.event_rewards
  drop constraint event_rewards_event_id_fkey,
  add constraint event_rewards_event_id_fkey foreign key (event_id) references public.events (id) on delete cascade;
