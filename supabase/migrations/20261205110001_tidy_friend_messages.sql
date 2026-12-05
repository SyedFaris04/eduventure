-- Friend messages are deleted after 30 days (decision #86), so the privacy page's promise holds even for a
-- conversation nobody writes in again (sending a message already tidied that conversation). A reported message stays
-- hidden with its report for moderators, as before.
create extension if not exists pg_cron with schema pg_catalog;

create or replace function public.tidy_friend_messages() returns int
language sql security definer set search_path = '' as $$
  with gone as (
    delete from public.friend_messages where created_at < now() - interval '30 days' and not hidden returning 1
  )
  select count(*)::int from gone
$$;
revoke execute on function public.tidy_friend_messages() from public, anon, authenticated;

-- Every day at 03:20 Malaysia time (19:20 UTC). Scheduling under the same name again replaces the job.
select cron.schedule('tidy-friend-messages', '20 19 * * *', 'select public.tidy_friend_messages()');
