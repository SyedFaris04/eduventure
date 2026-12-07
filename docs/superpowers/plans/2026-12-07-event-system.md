# Phase 4 Event System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run events from `/admin` with every rule checked on the server: times, eligibility, objectives built from activities the game already counts, capped rewards and a history. Festivals move into the same system without interrupting the live one.

**Architecture:**
- An `events` table, with festivals copied in. The old `festivals` table becomes a read-only view.
- Objectives, contributions (unique per source) and rewards live in their own tables.
- Triggers on the game's own records (answers, wins, harvests, lessons, quests) feed contributions, so no game function changes.
- Admin functions write `audit_logs`.
- An Event Hub page for players and an Events section in `/admin`.

**Tech Stack:** Supabase Postgres (security definer functions, triggers, RLS), React 19 + TypeScript 7, TanStack Query, i18next (7 locales), vitest (unit and `vitest.rls.config.ts`), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-07-event-system-design.md`

## Global Constraints

- Work in `C:\dev\eduventure` (`cd /c/dev/eduventure` in every shell) on branch `phase4-events`.
- Rewards only through `security definer` functions; every DB change is a migration; rules and age rules on the server; every button works; no fake players.
- Player-facing text in all 7 locales (parity test). An event's name and description are stored in English and Malay; the other five locales show the English. `/admin` stays English.
- New player screens fit 740 × 360, 640 × 300 and 844 × 390 without page scrolling and pass the axe check.
- Server tests for every new and changed function; `tests/sql/security-ok.sql` stays at `problems: 0`. Internal functions taking a player id are revoked from `public, anon, authenticated`.
- Test sign-ins pass `test: true` (decision #84). Test accounts are those with `raw_user_meta_data ->> 'test' = 'true'`.
- Migrations: `20261207100000`, `20261207100100`, `20261207100200`, in task order. Push each with `npx supabase db push --remote --yes` before its server test runs. Run server tests one file at a time.
- **SQL rule tests** follow `tests/sql/focus-ok.sql`: one `do $$ … $$` block that always ends with `raise exception '<name>: ok=% fails=%'`, so it rolls back.
  - In a SQL test, a repeated function call must depend on the loop row, or Postgres runs it once.
- Caps per event: at most **3 objectives, 300 XP, 150 gold, one item**. Claim window: until **7 days** after the end. Times are timestamps; the end is exclusive.
- Age bands are `age_band_for()`'s values: `under13`, `teen`, `adult` (an `unknown` age is treated as `under13`).
- Malaysia time for festival days: `Asia/Kuala_Lumpur`.
- No countdowns or "last chance" text: the hub shows end dates.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Rulings on spec gaps (made while planning)

- **Preview:** `festival_previews` (one row per admin) keeps its name and now references `events(id)`, so an admin can preview a challenge too. `active_festivals` still reads only festival rows (through the view).
- **Deleting drafts:** `admin_delete_event(p_id)`, for drafts never published, so the browser test (and the owner) can remove a mistaken draft. Published events are never deleted, only ended.
- **Test events:** the server tests create `test_only` challenges through `admin_save_event` with the owner's admin account (from `.env.test.local`, as `parents.test.ts` does). The browser test's draft is deleted at the end.
- **The first event's creation** is a one-off step in Task 6: a Playwright script fills the admin form (it is not a test). It never publishes.
- **CLAUDE.md** says festival dates are edited in the `festivals` table. That line changes to `/admin → Events`.

## Review Focus

1. **The switch-over while a festival is live:** after the migration, `my_festivals()` still lists `year_end_2026` (5 Dec 2026 to 3 Jan 2027), its missions are still offered, and the stall still sells. (Test in Task 1.)
2. **A festival's start date changed in `/admin`** moves its festival-long missions with it, as the old trigger did. (Test in Task 2.)
3. **An admin edits a live challenge's goals or rewards:** refused ("A live event's goals and rewards can't change"). Changing only its end is allowed. (Test in Task 2.)
4. **A player who becomes eligible mid-event** (reaches `min_level` on day 3) counts from then on, and nothing earlier is counted backwards. (Test in Task 3.)
5. **Claiming after the 7-day window, or for a draft or another player's event,** is refused, and the hub shows no Claim button then. (Test in Task 3; button in Task 4.)

---

### Task 1: The events model, with festivals moved in

**Files:**
- Create: `supabase/migrations/20261207100000_events.sql`
- Create: `tests/sql/events-ok.sql`
- Test: `tests/rls/festivals.test.ts` (unchanged; must pass before and after)

**Interfaces:**
- Produces, in the migration:
  - **`events`:**
    - identity: `id text primary key check (id ~ '^[a-z0-9_]{1,40}$')`, `kind text check in ('festival','challenge')`, `festival_kind text check in ('school_holiday','cny','raya','merdeka','deepavali')`, required when `kind = 'festival'` and null otherwise;
    - text: `name_en`, `name_ms`, `description_en`, `description_ms` (`text`, at most 80 / 80 / 240 / 240 characters; required for challenges);
    - times: `starts_at timestamptz not null`, `ends_at timestamptz not null check (ends_at > starts_at)`, `published_at timestamptz`, `ended_early_at timestamptz`;
    - eligibility: `min_level int not null default 1`, `max_level int`, `age_bands text[] not null default '{under13,teen,adult}'`;
    - rewards: `reward_xp int not null default 0 check (between 0 and 300)`, `reward_gold int not null default 0 check (between 0 and 150)`, `reward_item text references shop_items(id)`;
    - `test_only boolean not null default false`;
    - `created_by uuid`, `created_at timestamptz default now()`.
  - **`event_objectives`:**
    - `(event_id text references events on delete cascade, idx int check (idx between 1 and 3), primary key (event_id, idx))`;
    - `kind text check in ('answer_correct','answer_subject','answer_topic','defeat_monsters','defeat_island','harvest','lesson','story_quest')`;
    - `subject_id text`, `topic text`, `island_id text references islands`;
    - `target int check (target between 1 and 200)`.
  - **`event_contributions`:** `(event_id, user_id, idx, source text, created_at, primary key (event_id, user_id, idx, source))`.
  - **`event_rewards`:** `(event_id, user_id, claimed_at, xp, gold, item text, primary key (event_id, user_id))`.
  - **Access:** RLS on all four. Players read nothing directly (revoked from `anon, authenticated`).
  - **Festivals:**
    - the 6 `festivals` rows are copied in as `kind = 'festival'`, published, with `starts_at = starts_on 00:00 Asia/Kuala_Lumpur` and `ends_at = (ends_on + 1) 00:00 Asia/Kuala_Lumpur`;
    - the table is dropped and replaced by **view `festivals(id, kind, starts_on, ends_on)`**: `kind` = `festival_kind`, days in Malaysia time, `ends_on = ends_at - 1 day`;
    - only `select` is granted to `authenticated` (no insert, update or delete);
    - `festival_previews.festival_id` now references `events(id)`.
  - **`festival_moved()`:** re-created as a trigger on `events`, `after update of starts_at` for festival rows. It moves festival-long missions from the old Malaysia start day to the new one, as before.
  - **Internal `event_status(e public.events) returns text`:** `draft` | `upcoming` | `live` | `ended`, from `now()`, `published_at` and `ended_early_at`.

- [ ] **Step 1: Write the failing test**

`tests/sql/events-ok.sql` checks, as postgres:
- **The festivals view:** it lists exactly `year_end_2026 2026-12-05..2027-01-03`, `cny_2027 2027-01-30..2027-02-20`, `raya_2027 2027-02-09..2027-03-17`, `merdeka_2027 2027-08-24..2027-09-16` and `deepavali_2027 2027-10-20..2027-11-03`, plus any sixth row it had before.

  Before writing the test, record the six rows: `select id, kind, starts_on, ends_on from festivals`.
- **The live festival:** `active_festivals(<newest test account>)` includes `year_end_2026` while today in Malaysia is within its days.
- **The view is read-only:** `has_table_privilege('authenticated', 'public.festivals', 'INSERT')` is false.
- **Status:**
  - `event_status` of a test challenge with `published_at` null is `draft`;
  - starting tomorrow, `upcoming`;
  - started an hour ago and ending in an hour, `live`;
  - `ended_early_at` set, `ended`.
- **A festival date move:** moving `cny_2027`'s `starts_at` one day later moves a `player_missions` row with `period_start = '2027-01-30'` on a `f_cny_*` festival template to `'2027-01-31'`.

- [ ] **Step 2: Run it, and the festival test, to see the state before**

Run:
- `npx supabase db query --remote --yes -f tests/sql/events-ok.sql`. Expected: an error (`events` does not exist).
- `npx vitest run --config vitest.rls.config.ts tests/rls/festivals.test.ts`. Expected: PASS (the baseline).

- [ ] **Step 3: Write the migration and push it**

- [ ] **Step 4: Run the tests**

Run:
- `events-ok.sql`, expecting `ok=t`;
- the `festivals`, `missions` and `shop` server tests;
- `npx vitest run src/features/admin/FestivalPreview.test.tsx`;
- `security-ok.sql`, expecting `problems: 0`.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261207100000_events.sql tests/sql/events-ok.sql
git commit -m "feat(events): events model; festivals moved in, the old table now a read-only view"
```

### Task 2: Admin functions and history

**Files:**
- Create: `supabase/migrations/20261207100100_event_admin.sql`
- Create: `tests/rls/events.test.ts`
- Modify: `tests/sql/events-ok.sql`

**Interfaces:**
- Consumes: Task 1's tables and `event_status`.
- Produces: every function below is `security definer` and checks `has_role(array['admin'])` first, else `42501` 'Admins only'. Each change is written to `audit_logs (actor_id, action, target, data)` with `action` in `event.created`, `event.edited`, `event.scheduled`, `event.previewed`, `event.ended` or `event.deleted`, and `target = 'event:' || id`.
  - **`admin_save_event(p jsonb) returns jsonb`:**
    - creates or edits a challenge (`p.id` new or existing): names and descriptions, `starts_at`, `ends_at`, levels, `age_bands`, `objectives` (array of `{kind, subject_id?, topic?, island_id?, target}`), rewards, `test_only`;
    - on a festival, only `starts_at` and `ends_at` can change;
    - **refusals** (`P0001`):
      - "At most 3 goals";
      - "Rewards are capped at 300 XP and 150 gold";
      - "That item can't be a reward" (a festival item, or a craft-only item);
      - "A live event's goals and rewards can't change" (once live, only `ends_at` may change);
      - "An event that has ended can't change";
      - a goal whose subject, topic or island has no questions or monsters: "That goal can't be done";
    - returns the event as `admin_events` lists it.
  - **`admin_schedule_event(p_id text) returns jsonb`:** sets `published_at`. Refused for festivals (already published) and for events that have ended.
  - **`admin_end_event(p_id text) returns jsonb`:** sets `ended_early_at = now()`. Refused unless the event is live or upcoming.
  - **`admin_delete_event(p_id text) returns void`:** drafts only, else "Only drafts can be deleted".
  - **`admin_preview_event(p_id text) returns jsonb`:** upserts `festival_previews (user_id, festival_id)`. With `null`, it clears the preview.
  - **`admin_events() returns jsonb`:** every event, newest first, each with `status`, objectives, rewards and `test_only`, and for a festival its `festival_kind`.
  - **`admin_event_report(p_id text) returns jsonb`:** `{ players, completed, claimed, objectives: [{idx, kind, target, reached}], history: [{action, at, by, data}] }`:
    - `players` and `completed` count real players only, unless the event is `test_only`;
    - `history` comes from `audit_logs`, newest first.

- [ ] **Step 1: Write the failing tests**

`tests/rls/events.test.ts` uses the admin account (`TEST_ADMIN_EMAIL`) and one guest (`test: true`):
- **"only admins manage events":** the guest's call to each of the seven functions errors (`42501`).
- **"saving is checked":** each refusal above with its message:
  - 4 goals;
  - 400 XP;
  - a festival item as the reward;
  - a goal on a topic with no questions.
- **"a draft, then scheduled, then ended, with its history":**
  - save a `test_only` challenge (`id: 'test_ev_' + Date.now()`);
  - `admin_events` shows `status: 'draft'`;
  - schedule it, and the status is `live` (it started a minute ago);
  - end it, and the status is `ended`;
  - `admin_event_report().history` actions are `['event.ended', 'event.scheduled', 'event.created']`.
- **"a live event's goals are locked, its end is not":**
  - on a scheduled live test event, changing `objectives` errors /goals and rewards can't change/;
  - changing `ends_at` succeeds.
- **"only drafts can be deleted":**
  - deleting the ended event errors;
  - a fresh draft deletes.

`events-ok.sql` adds:
- **"a festival's dates edited through admin_save_event move its missions":** acting as the admin through `request.jwt.claims`, the same move as Task 1's check, done with `admin_save_event` on `cny_2027`.

- [ ] **Step 2: Run them to see them fail**

- [ ] **Step 3: Write the migration and push it**

- [ ] **Step 4: Run the tests**

Run:
- `events.test.ts`;
- `events-ok.sql`, expecting `ok=t`;
- `security-ok.sql`, expecting `problems: 0`.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261207100100_event_admin.sql tests/rls/events.test.ts tests/sql/events-ok.sql
git commit -m "feat(events): admin functions to save, schedule, preview, end, delete and review events, with history"
```

### Task 3: Counting, eligibility and rewards (server)

**Files:**
- Create: `supabase/migrations/20261207100200_event_play.sql`
- Modify: `tests/rls/events.test.ts`, `tests/sql/events-ok.sql`

**Interfaces:**
- Consumes: Tasks 1 and 2.
- Produces:
  - **`event_eligible(p_user uuid, e public.events) returns boolean`** (internal):
    - published, or previewed by this user;
    - `player_level` within the levels;
    - `age_band_for(birth_year)` in `age_bands` (`unknown` counts as `under13`);
    - `test_only` only for test accounts.
  - **`event_count(p_user uuid, p_kind text, p_subject text, p_topic text, p_island text, p_source text) returns void`** (internal). For each **live** challenge (by `event_status`, or previewed by this player) the player is eligible for, and each objective of that kind matching the subject, topic or island, it does `insert into event_contributions … on conflict do nothing`.
  - **Triggers,** each `security definer`, calling `event_count`:
    - `question_attempts` after insert where `correct`: kinds `answer_correct`, `answer_subject` (the question's subject), `answer_topic` (subject and topic); source `'q:' || question_id`;
    - `encounters` after update when `status` becomes `won`: `defeat_monsters`, and `defeat_island` (the monster's island); source `'b:' || id`;
    - `harvest_cooldowns` after insert or update: `harvest`; source `'h:' || place || ':' || x || ':' || y || ':' || ready_at`;
    - `lesson_attempts` after update when `status` becomes `completed`: `lesson`; source `'l:' || lesson_id`;
    - `story_progress` after update when `completed_at` goes from null to set: `story_quest`; source `'s:' || quest_id`.

    Each trigger first exits when no challenge is live (one indexed lookup on `events`).
  - **`my_events() returns jsonb`,** granted to `authenticated`: `{ live: [...], upcoming: [...], past: [...] }`.
    - A challenge entry: `{id, kind, name, description, starts_at, ends_at, status, objectives: [{idx, kind, subject, topic, island, target, progress}], reward: {xp, gold, item}, complete, claimed, can_claim, preview}`.
    - `name` and `description` are in Malay when the caller's `settings.language` is `ms`, else English.
    - A festival entry: `{id, kind: 'festival', festival_kind, starts_at, ends_at, status}`.
    - Lists hold only events the player is eligible for. `past` holds the player's own past challenges with any contribution, most recent 10.
    - `can_claim` = complete, not claimed, and `now() < ends_at + 7 days` (or `ended_early_at + 7 days`).
  - **`claim_event_reward(p_event text) returns jsonb`,** granted to `authenticated`. It runs only when `can_claim`, else `P0001` with one of:
    - "Not finished yet";
    - "Reward already claimed";
    - "This event is over";
    - "Not your event" (not eligible, a draft, or a festival).

    It pays `reward_xp` and `reward_gold` (`player_xp`, `level_for_xp`, `player_wallets`), inserts `player_items` on conflict do nothing, writes `event_rewards`, and returns `{xp, gold, item, totals, leveled_up}`.

- [ ] **Step 1: Write the failing tests**

`events.test.ts` adds. Each event is a `test_only` challenge made by the admin:
- objectives `answer_correct` 2 and `defeat_monsters` 1;
- 50 XP, 20 gold, item `herb_crown`;
- starts 1 minute ago, ends in 2 hours, scheduled.

The tests:
- **"late joining: a player who starts after the event began completes it and claims once":**
  - a fresh guest (adult) wins a sproutling battle with right answers (the `start_encounter` / `answer_question` loop from `missions.test.ts`);
  - `my_events().live` has the event with every objective's `progress` ≥ target, `complete: true` and `can_claim: true`;
  - the claim raises XP and gold by exactly 50 / 20, and the player owns `herb_crown`;
  - a second claim errors /already claimed/.
- **"claim before finishing is refused":** a second guest's claim on the same event errors /Not finished yet/.
- **"eligibility is enforced":**
  - an event with `age_bands: ['adult']`: an under-13 guest doesn't see it in `my_events`, a right answer adds no progress, and its claim errors /Not your event/;
  - an event with `min_level: 5`: a level-1 guest doesn't see it.
- **"the server's clock decides":**
  - an event starting tomorrow is in `upcoming` with no progress after a right answer;
  - after `admin_end_event`, a right answer adds nothing.
- **"a draft is invisible to players":** a saved but unscheduled test event isn't in the guest's `my_events`.

`events-ok.sql` adds (direct inserts as postgres, on a live test event for the newest test account):
- **duplicates:** the same `question_attempts` row inserted twice (same question, `correct`) → `answer_correct` progress 1; a `lesson_attempts` row for one lesson set to `completed`, then a second attempt for that lesson completed → `lesson` progress 1;
- **eligible from now on:** a player below `min_level` answers right (no progress), then reaches the level (`player_xp` updated), then answers right again → progress 1, not 2;
- **the claim window:** for an event that ended 8 days ago and is complete, acting as the player, `claim_event_reward` raises "This event is over", and `my_events` shows `can_claim` false.

- [ ] **Step 2: Run them to see them fail**

- [ ] **Step 3: Write the migration and push it**

- [ ] **Step 4: Run the tests and their neighbours**

Run:
- `events.test.ts` and `events-ok.sql`, expecting `ok=t`;
- the `missions`, `battles`, `harvest`, `academy`, `story` and `festivals` server tests;
- `security-ok.sql`, expecting `problems: 0`.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261207100200_event_play.sql tests/rls/events.test.ts tests/sql/events-ok.sql
git commit -m "feat(events): contributions counted once from the game's own records, eligibility, and capped rewards"
```

### Task 4: The Event Hub

**Files:**
- Create: `src/features/events/eventsApi.ts`, `src/features/events/EventHub.tsx`, `src/features/events/EventsPage.tsx`, `src/features/events/objectiveText.ts`
- Modify: `src/app/App.tsx` (route `/events`), `src/features/home/HomePage.tsx`, `src/features/home/HomeLobby.tsx`, `src/features/journal/JournalPage.tsx` (a link), the 7 locale files
- Test: `src/features/events/EventHub.test.tsx`, `src/features/events/objectiveText.test.ts`; extend `tests/e2e/phone-fit.spec.ts`, `tests/e2e/a11y.spec.ts`

**Interfaces:**
- Consumes: `my_events()` and `claim_event_reward(p_event)` (Task 3).
- Produces:
  - `type EventGoal = { idx: number; kind: string; subject: string | null; topic: string | null; island: string | null; target: number; progress: number }`;
  - `type GameEvent = { id; kind: 'festival' | 'challenge'; festival_kind?; name?; description?; starts_at; ends_at; status; objectives?: EventGoal[]; reward?: { xp; gold; item }; complete?; claimed?; can_claim?; preview? }`;
  - `eventsKey(uid) = ['events', uid]`;
  - `objectiveText(t, g: EventGoal): string`, the automatic wording;
  - `EventHub({ uid })`.

**English copy** (`events.*`):

| Key | Text |
|---|---|
| `title` | Events |
| `open` | Events |
| `live` | On now |
| `upcoming` | Coming up |
| `past` | Past events |
| `ends` | Until {{date}} |
| `starts` | Starts {{date}} |
| `none` | No events right now. Check back soon. |
| `reward` | Reward |
| `claim` | Claim reward |
| `claimed` | Reward claimed |
| `finished` | Finished |
| `notFinished` | Not finished |
| `preview` | Preview (only you can see this) |
| `festivalLink` | Festival missions and stall |
| `claimFailed` | Couldn't claim that reward. Please try again. |
| `goal.answer_correct` | Answer {{target}} questions correctly |
| `goal.answer_subject` | Answer {{target}} {{subject}} questions correctly |
| `goal.answer_topic` | Answer {{target}} {{topic}} questions correctly |
| `goal.defeat_monsters` | Win {{target}} battles |
| `goal.defeat_island` | Win {{target}} battles on {{island}} |
| `goal.harvest` | Harvest {{target}} times |
| `goal.lesson` | Finish {{target}} lessons |
| `goal.story_quest` | Finish {{target}} story quests |

`{{island}}` is `regions.<id>.name`; `{{subject}}` is `battle.subject.<id>`; `{{topic}}` is the topic as stored (topics are English in the question bank).

- [ ] **Step 1: Write the failing tests**
- **`objectiveText.test.ts`:** each kind's sentence, with the island and subject names filled in.
- **`EventHub.test.tsx`** (mock `supabase.rpc`):
  - **"shows live, upcoming and past events, with goals and progress":** a live challenge with 2 goals at 1/2 and 0/1, an upcoming one, and a past one.
  - **"Claim pays and then says Reward claimed":** `claim_event_reward` called with the id.
  - **"no Claim button when it can't be claimed":** after the window, or unfinished.
  - **"a festival links to its missions and stall".**
  - **"the empty state".**
  - **"a preview is labelled".**

- [ ] **Step 2: Run them to see them fail**

- [ ] **Step 3: Build the page, links and copy**
- The hub is a full page like My learning: a back link, the title, then `Paged` lists (one event per page on short screens).
- Home gets a button, the phone lobby a tile, and the Journal a link.
- Festival entries link to `/journal` (Missions tab) and the shop's stall.

- [ ] **Step 4: Unit tests, types and the phone sizes**

Run `npx vitest run src/features/events/ src/i18n/` and `npx tsc -b`.

The browser tests:
- **`phone-fit`'s signed-in test:**
  - route `**/rest/v1/rpc/my_events*` with stand-in data (a live challenge with 3 goals, an upcoming event, a festival, and a past event);
  - visit `/events`;
  - `expectFits`.
- **`a11y`:** add `/events` to the signed-in paths.

Run `npx playwright test tests/e2e/phone-fit.spec.ts tests/e2e/landscape.spec.ts tests/e2e/a11y.spec.ts --project=online`.

- [ ] **Step 5: Commit**

```bash
git add src/features/events/ src/app/App.tsx src/features/home/ src/features/journal/ src/i18n/locales/ tests/e2e/
git commit -m "feat(events): the Event Hub"
```

### Task 5: The admin Events section

**Files:**
- Create: `src/features/admin/EventsAdmin.tsx`, `src/features/admin/eventForm.ts`
- Modify: `src/features/admin/AdminPage.tsx` (the section, admins only; `FestivalPreview` is replaced by the events list's Preview)
- Test: `src/features/admin/EventsAdmin.test.tsx`, `src/features/admin/eventForm.test.ts`; create `tests/e2e/events.spec.ts`

**Interfaces:**
- Consumes: the Task 2 admin functions; `quest_catalog()` for the subjects and topics that have questions.
- Produces:
  - **`eventForm.ts`:**
    - `type EventDraft` mirrors `admin_save_event`'s input;
    - `toPayload(d: EventDraft): object`: Malaysia-time inputs `yyyy-mm-ddThh:mm` become ISO times;
    - `checkDraft(d): string[]`: the same caps the server checks, shown before saving.
  - **`EventsAdmin()`:**
    - **the list:** each event with its status and its actions, Edit, Schedule, Preview / Stop preview, End now, Delete (drafts) and Report;
    - **the form:**
      - name and description in English and Malay;
      - start and end (Malaysia time);
      - minimum and maximum level;
      - age bands (three checkboxes);
      - up to 3 goals, each a kind with a subject, topic or island select and a target;
      - XP, gold, and an item (from `shop_items`, not festival or craft-only);
      - for festivals, only start and end;
    - **the report:** the numbers and the history.

- [ ] **Step 1: Write the failing tests**
- **`eventForm.test.ts`:**
  - "Malaysia times become UTC" (`2026-12-14T00:00` → `2026-12-13T16:00:00.000Z`);
  - "the caps are checked before saving" (4 goals, 301 XP, end before start).
- **`EventsAdmin.test.tsx`** (mock `rpc`):
  - "lists events with their status";
  - "saving sends the payload";
  - "a live event's goals are read-only";
  - "a festival shows only its dates";
  - "Delete only on drafts".
- **`tests/e2e/events.spec.ts`**, skipped without `.env.test.local`:
  - the admin signs in at `/login`, opens `/admin`, and creates "E2E check event" with one goal (answer 2 questions correctly) and 10 XP, starting now and ending in a day;
  - it appears as Draft;
  - Preview, then `/events` shows it with "Preview (only you can see this)";
  - back in `/admin`: Stop preview, then Delete; the list no longer has it.

- [ ] **Step 2: Run them to see them fail**

- [ ] **Step 3: Build the section**

- [ ] **Step 4: Run the tests**

Run:
- `npx vitest run src/features/admin/` and `npx tsc -b`;
- `npx playwright test tests/e2e/events.spec.ts --project=online`.

- [ ] **Step 5: Commit**

```bash
git add src/features/admin/ tests/e2e/events.spec.ts
git commit -m "feat(admin): Events section: create, schedule, preview, end, delete and review"
```

### Task 6: The first event, docs and the full check

**Files:**
- Create: `docs/EVENT_SYSTEM.md`, written for the owner. It covers:
  - creating, scheduling, previewing, ending, deleting and reviewing an event;
  - the caps;
  - what counts (once per question, battle, harvest, lesson or quest);
  - eligibility;
  - the claim window;
  - festivals in the system, with their dates now edited in `/admin`;
  - checking an event before it starts.
- Modify:
  - `CLAUDE.md`: the festival-dates line now points to `/admin → Events`, plus a pointer to `EVENT_SYSTEM.md`;
  - `docs/decisions.md`: #93, the event system;
  - `docs/TECHNICAL_ARCHITECTURE.md`, `docs/CHANGELOG.md`, `docs/TRACKER.md`, `docs/IMPROVEMENT_ROADMAP.md` (Phase 4 statuses), `docs/PRODUCT_AUDIT.md` (the events row), `docs/TESTING_REPORT.md` (a Phase 4 section).

- [ ] **Step 1: Create "Fractions Week" as a draft through `/admin`.**

  A one-off Playwright script in the scratchpad signs in as the admin and fills the form:
  - names "Fractions Week" / "Minggu Pecahan";
  - descriptions "A week of fractions: answer, battle and learn." / "Seminggu pecahan: jawab, bertarung dan belajar.";
  - the dates: the next Monday 00:00 to the following Monday 00:00, Malaysia time;
  - every age and level;
  - goals: right answers in the topic Fractions (mathematics) 20, battles won on Mathematics Mountains 5, lessons 2;
  - rewards: 100 XP, 50 gold, item `leaf_crown`.

  It saves without scheduling. Check that `admin_events` shows it as a draft.

- [ ] **Step 2: Write the docs**

- [ ] **Step 3: Run the full check**

Run:
- `npm test`, `npm run build`, `npm run build:pages` then `npm run check:pages`;
- `npx playwright test --project=offline --project=site`;
- every `tests/rls` file and every online browser spec, one at a time. Add `events` to the runner's list, and start the runner as its own process;
- `security-ok.sql`, `focus-ok.sql`, `missions-ok.sql` and `events-ok.sql`.

Expected: all pass, `problems: 0`, and `ok=t` three times.

- [ ] **Step 4: Commit**

```bash
git add docs/ CLAUDE.md
git commit -m "docs: event system, decision #93, Phase 4 tracker, changelog and testing report"
```
