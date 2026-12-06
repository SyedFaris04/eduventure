-- Phase 3 review fix: the "Visit a friend's island" mission is taken out of the pool for now. Visiting needs the
-- friend's 6-letter island code, which the game gives no way to share (under-13s chat in set phrases), so the mission
-- was often impossible, against decision #92's "never an impossible mission". Its counting stays (visit_island), so
-- putting it back is one line: set pool = 'activity' once the friend list can open a friend's island.
update public.mission_templates set pool = null where id = 'd_visit_1';
