# Security review (Phase 1, 5 December 2026)

Written for the owner and anyone changing the database. It reviews every table rule and server function on the live
project, and lists the risks that remain.

## How it was checked

- **The live project's own catalogue** (`pg_class`, `pg_proc`, `pg_policies`, grants) was queried on 5 Dec 2026, so the
  review covers what is really deployed, not what the migration files say.
- The checks that can be repeated are saved as **`tests/sql/security-ok.sql`**. Run it after any database change:

  ```
  npx supabase db query --remote --yes -f tests/sql/security-ok.sql
  ```

  It must report `problems: 0`.
- The checks were confirmed not to be empty. Their patterns match:
  - 41 internal helpers that take a player's id;
  - 12 parent and teacher functions;
  - the 6 rules that allow direct writes.
- The behaviour behind each rule is covered by the 36 server test files in `tests/rls`, which try to cheat.

## Results

| Check | Result |
|---|---|
| Row-level security on every table | **Yes**, on all 91 tables in `public` |
| Server functions with a fixed `search_path` | **All 203** |
| Server functions callable without signing in | **None** |
| Server functions players can call | 130. None takes another player's id except the parent and teacher functions below |
| Internal helpers that take a player id (for example `after_answer`, `bump_missions`, `visibility_reason`) | 41, **none callable by players** |
| Parent and teacher functions that take a child's or student's id | 12. The 9 that players can call each start with `own_child` or `own_class`, which refuse anyone who isn't that child's approved parent or that class's teacher |
| Direct writes from the app | 6 rules on 4 tables, all limited to the player's own row (see below) |
| Answer keys (`question_keys`, `lesson_step_keys`) | Readable only by the `admin` and `educator` roles |
| Storage buckets / live-update tables | None / none |
| Secret keys in the repository or the built site | **None.** The only "service_role" text in the built site is the Supabase library checking a key's prefix. Only `.env.example` is committed |
| Unreviewed content served | **No.** The draft switch was turned off on 5 Dec after the owner published every lesson |
| Player numbers in `/admin` (decision #85) | `admin_stats` refuses everyone but admins (server test), and returns totals only |
| Friend messages | Deleted after 30 days by a daily job, `tidy-friend-messages` (decision #86). Reported messages stay with the report |

### The four tables the app writes to directly

| Table | What a player can write | What guards it |
|---|---|---|
| `characters` | Name and appearance of their own hero | Triggers: the blocked-words name filter (`check_character_name`), items must be owned (`check_items_owned`), the character rules (`check_character`). Checks: appearance shape, name 3–24 characters |
| `academic_profiles` | Their own school level, country, curriculum, grade, subjects, goals | Trigger `check_academic_profile` |
| `user_settings` | Their own time zone and streak view | Trigger `check_timezone` |
| `user_privacy_settings` | Their own visibility choices | The player's choice can only hide them. `visibility_reason` checks, in order, a ban, a parent's hide, and an under-13 still waiting for a parent, before the player's own setting |

Everything else of value (XP, gold, items, answers, rewards, ratings, missions, buildings, friends, chat, duels)
changes only through server functions.

## Risks that remain

None of these is a hole in the rules. Most need a decision or an outside service.

| # | Risk | Effect | What would fix it | Who |
|---|---|---|---|---|
| 1 | **No CAPTCHA on guest sign-up.** The only brake is Supabase's limit per address (30 guest sign-ins an hour in `config.toml`; the live value hasn't been read) | Scripted account creation from many addresses | Turnstile CAPTCHA. But Supabase then requires a CAPTCHA on every sign-in, which would also block the automated tests that use the live project. See RELEASE_CHECKLIST, decision needed | Owner decides |
| 2 | **Public repository:** answer keys can be read on GitHub | A player could look answers up. Rewards for repeats are already zero, and duels pay nothing, so the gain is small. The arena and leaderboard are most exposed | Make the repository private (GitHub Pages then needs a paid plan or another host) | Owner |
| 3 | **Built-in email:** a few emails an hour | Sign-up and reset emails fail beyond that | Custom SMTP | Owner |
| 4 | **Tests share the live project** (decisions #59, #84) | Test data sits beside real data, and test runs use the sign-in limit | Test accounts are now marked and left out of counts | Done; revisit at launch |
| 5 | **Backups not verified** | Data loss can't be undone | Check the plan's backups in the dashboard, and try a restore | Owner |
| 6 | **Nobody is named as moderator,** and reporters aren't told the outcome | Reports could sit unread | Name moderators and a response time; tell reporters "we looked at it" | Owner; then a small feature |
| 7 | **Room server positions aren't checked.** It trusts the player's sign-in for who they are, but not where they say they are | A modified app could show its hero somewhere odd. Nothing of value depends on position (decision #42) | Accepted | — |
| 8 | **Players can edit their own user metadata,** including the test mark | A player could hide themselves from the owner's counts | Accepted: the mark only affects counting (decision #84) | — |

## Next review

Rerun `tests/sql/security-ok.sql` after every migration. Repeat this full review before the public launch, and again
when co-op or events add new tables.
