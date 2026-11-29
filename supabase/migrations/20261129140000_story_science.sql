-- Story chapter two, "The Withering Forest", on Science Island (decision #62). Same rules as chapter one
-- (20261129100000_story.sql): story_sync checks every win, boss and hand-over. Keep in step with
-- src/features/story/chapters.ts (a unit test checks the copy).

insert into public.story_quests (id, chapter, sort, giver, xp, gold, item, title) values
  ('sc_station', 'science_island', 6, 'scientist', 60, 40, null, null),
  ('sc_samples', 'science_island', 7, 'scientist', 60, 40, null, null),
  ('sc_experiment', 'science_island', 8, 'scientist', 80, 50, null, null),
  ('sc_rafflesia', 'science_island', 9, 'scientist', 150, 100, null, 'forest_guardian'),
  ('sc_voyage', 'science_island', 10, 'boatman', 0, 30, null, null);

insert into public.story_steps (quest_id, step, kind, target, amount) values
  ('sc_station', 1, 'talk', 'scientist', 1),
  ('sc_station', 2, 'win', 'science_island', 2),
  ('sc_station', 3, 'talk', 'scientist', 1),
  ('sc_samples', 1, 'talk', 'scientist', 1),
  ('sc_samples', 2, 'deliver', 'herbs', 3),
  ('sc_samples', 3, 'deliver', 'stone', 2),
  ('sc_experiment', 1, 'talk', 'scientist', 1),
  ('sc_experiment', 2, 'win', 'science_island', 4),
  ('sc_experiment', 3, 'talk', 'scientist', 1),
  ('sc_rafflesia', 1, 'talk', 'scientist', 1),
  ('sc_rafflesia', 2, 'boss', 'raja_rafflesia', 1),
  ('sc_rafflesia', 3, 'talk', 'scientist', 1),
  ('sc_voyage', 1, 'talk', 'boatman', 1),
  ('sc_voyage', 2, 'sail', 'mathematics_mountains', 1);
