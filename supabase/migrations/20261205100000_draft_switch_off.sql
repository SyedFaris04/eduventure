-- Every lesson and question is now approved by a person and published (5 Dec 2026), so players are served published
-- content only, as the standing rule says. Turn this back on only in a development project (decision #15).
update public.app_settings set allow_draft_questions = false;
