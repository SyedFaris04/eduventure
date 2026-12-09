-- The five notebook achievements move to "collection" (decision #96): on a phone held sideways the Journal shows two
-- achievement categories a page, and "learning" with five more rows had to shrink below half size to fit.
insert into public.achievements (id, category, goal, sort) values
  ('notebook_greenhaven', 'collection', 5, 27),
  ('notebook_science', 'collection', 5, 28),
  ('notebook_maths', 'collection', 5, 29),
  ('notebook_tech', 'collection', 5, 30),
  ('notebook_language', 'collection', 5, 31)
on conflict (id) do update set category = excluded.category;
