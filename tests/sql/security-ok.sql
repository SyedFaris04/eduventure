-- Security checks on the database (SECURITY_REVIEW.md). Each row in "list" is a problem; "problems: 0" means every
-- check passed. Run after any database change:
--   npx supabase db query --remote --yes -f tests/sql/security-ok.sql
with fn as (
  select p.oid, p.proname, p.prosrc, p.proconfig, p.prosecdef, pg_get_function_identity_arguments(p.oid) as args
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
), problems as (
  select 'table without row-level security: ' || c.relname as problem
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity
  union all
  select 'server function without a fixed search_path: ' || proname from fn
    where prosecdef and not exists (select 1 from unnest(coalesce(proconfig, '{}')) c where c like 'search_path=%')
  union all
  select 'server function callable without signing in: ' || proname from fn
    where prosecdef and has_function_privilege('anon', oid, 'execute')
  union all
  -- Internal helpers take a player's id; players must never be able to call them for someone else.
  select 'players can call a function that takes a player id: ' || proname || '(' || args || ')' from fn
    where prosecdef and has_function_privilege('authenticated', oid, 'execute')
      and args ~ '\mp_(user|uid|player|owner|target|other)[a-z_]* uuid'
  union all
  -- Parent and teacher functions take a child's or student's id and must check the caller first.
  select 'parent or teacher function without its check: ' || proname from fn
    where prosecdef and has_function_privilege('authenticated', oid, 'execute')
      and ((args ~ '\mp_child uuid' and prosrc !~ 'own_child') or (args ~ '\mp_student uuid' and prosrc !~ 'own_class'))
  union all
  select 'answer keys readable by players: ' || tablename || ' ' || policyname from pg_policies
    where schemaname = 'public' and tablename in ('question_keys', 'lesson_step_keys') and cmd in ('SELECT', 'ALL')
      and coalesce(qual, '') !~ 'has_role'
  union all
  -- Only these four tables take direct writes (each checked by triggers); everything else goes through functions.
  select 'direct write on a table not on the reviewed list: ' || tablename || ' ' || policyname from pg_policies
    where schemaname = 'public' and cmd <> 'SELECT'
      and tablename not in ('user_settings', 'academic_profiles', 'characters', 'user_privacy_settings')
  union all
  select 'direct write not limited to the player''s own row: ' || tablename || ' ' || policyname from pg_policies
    where schemaname = 'public' and cmd <> 'SELECT'
      and ((qual is not null and qual !~ 'auth\.uid\(\)') or (with_check is not null and with_check !~ 'auth\.uid\(\)'))
  union all
  select 'public storage bucket: ' || id from storage.buckets where public
)
select count(*) as problems, coalesce(jsonb_agg(problem), '[]'::jsonb) as list from problems;
