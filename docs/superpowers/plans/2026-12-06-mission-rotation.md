# Phase 3 Mission Rotation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Each player gets their own three daily and three weekly missions (learning, recent, new), always doable, with one swap a day, paying the same as now.

**Architecture:** The server chooses: `ensure_missions` calls a new internal `pick_missions` once per period, which reads the player's recent play and asks `mission_doable` about each template. Two new counted kinds (`defeat_island`, `visit_friend`) and `swap_mission` follow. The missions panel gains a Swap button; `/admin` gains the completion rate and the weekly variety.

**Tech Stack:** Supabase Postgres (security definer functions, RLS), React 19 + TypeScript 7, TanStack Query, i18next (7 locales), vitest (unit, and `vitest.rls.config.ts` against the live project), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-06-mission-rotation-design.md`

## Global Constraints

- Work in `C:\dev\eduventure` (`cd /c/dev/eduventure` in every shell; the Bash cwd resets) on branch `phase3-variety`.
- Rewards only through `security definer` functions; every DB change is a migration in `supabase/migrations/`; rules enforced on the server; every button works; no fake players.
- Every new string in all 7 locales (`src/i18n/locales/{en,ms,es,ar,zh,fr,ja}.json`; a parity test checks).
- Every changed screen fits 740 × 360, 640 × 300 and 844 × 390 without page scrolling and passes the axe check.
- Server tests for every new and changed function; `npx supabase db query --remote --yes -f tests/sql/security-ok.sql` stays at `problems: 0`. Internal functions taking a player id are revoked from `public, anon, authenticated`.
- Test sign-ins pass `{ options: { data: { test: true } } }` (decision #84).
- Push each migration with `npx supabase db push --remote --yes` before its server test runs. Timestamps: `20261206100000`, `20261206100100`, `20261206100200`, in task order.
- Run server tests one file at a time: `npx vitest run --config vitest.rls.config.ts tests/rls/<file>.test.ts`.
- SQL rule tests follow `tests/sql/focus-ok.sql`: one `do $$ … $$` block on the newest test account that always ends with `raise exception '<name>: ok=% …'`, so everything it writes is rolled back. To act as a player inside it: `perform set_config('request.jwt.claims', json_build_object('sub', v_user, 'role', 'authenticated')::text, true)`.
- Pay: a day's three regular missions pay 75–80 XP; a week's about 300 XP (the spec's table). Each pays once per period.
- No countdowns or loss messages in mission copy. Missions show "Today" and "This week", as now.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Rulings on spec gaps (made while planning)

- The template column the spec calls `slot` (learning or activity) is named **`pool`**. `slot` is the player's mission's place in the day: **`learning`, `recent` or `new`** (`player_missions.slot`).
- **Swap candidates:**
  - a learning mission swaps to the other learning template;
  - a recent or new mission swaps to any doable activity template;
  - never to one already in that day's set, and never back to the template swapped away (`player_missions.swapped_from`).
- **Old-style rows** (made before the release, `slot` null) count as the period's regular missions, so nobody gets a second set that day. They can't be swapped.
- **Deterministic tests:** rotation rules are tested in `tests/sql/missions-ok.sql` by calling `pick_missions` many times under set-up conditions. The live-API test checks only what is fixed for a new player: the learning slot exists, and the recent slot is `d_defeat_3` / `w_defeat_12` (no recent play).
- **The weekly story mission's counting** moves from `missions.test.ts` (which can no longer count on `w_story_3` being offered) to `missions-ok.sql`, through `bump_missions`.

## Review Focus

1. **Two calls at the start of a period at once** (Home and the Journal both fetch `my_missions`) must not create two sets: exactly 3 regular daily missions. (Test in Task 1.)
2. **Release day:** a player who already has today's old missions keeps exactly those 3, with no new set on top. (Test in Task 1.)
3. **A player whose subjects have no questions open to them** gets `d_correct_10` as the learning mission, never a subject mission with no questions. (Test in Task 1.)
4. **Swapping when no other candidate exists** (a learning mission whose other template isn't doable) is refused with "Nothing to swap to", and `can_swap` is false, so no dead button shows. (Test in Task 2.)
5. **The swap allowance follows the player's own day:** a swap is refused again the same local day, and allowed again on the next one. (Test in Task 2.)

---

### Task 1: The pool and the choosing (server)

**Files:**
- Create: `supabase/migrations/20261206100000_mission_rotation.sql`
- Create: `tests/sql/missions-ok.sql`
- Modify: `tests/rls/missions.test.ts`

**Interfaces:**
- Produces:
  - **`mission_templates.pool text`**, check in (`learning`, `activity`), null for festival and `d_returning_3`. The kind check adds `defeat_island` and `visit_friend`. The spec's 14 rows: update the 6 existing ones' rewards and pool, and insert `d_island_2`, `d_harvest_5`, `d_lesson_1`, `d_visit_1`, `w_subject_25`, `w_island_8`, `w_harvest_25` and `w_lesson_5`, with the spec's targets and rewards.
  - **`player_missions` gains:**
    - `slot text` (check `learning`, `recent`, `new`, or null);
    - `island_id text references public.islands (id)`;
    - `swapped_from text`;
    - `swapped_at timestamptz`.
  - **`recent_activities(p_user uuid) returns text[]`** (internal). Over the last 7 days, any of:
    - `'battle'` and `'island:<island_id>'`, from encounters won (`status = 'won'`, `ended_at`), with `monsters.island_id`;
    - `'harvest'`, from `harvest_cooldowns.ready_at`;
    - `'lesson'`, from `lesson_attempts.created_at` or `last_answer_at`;
    - `'story'`, from `story_progress.completed_at`.
  - **`mission_doable(p_user uuid, p_template text) returns boolean`** (internal). The spec's "Doable" rules:
    - a subject mission is doable when `topics_for(p_user)` has a subject;
    - story needs a quest without `completed_at`;
    - a visit needs:
      - `visit_refusal(p_user)` null;
      - a row in `friendships` with someone whose `island_visit_settings.open` is true and `visibility_reason` is null;
      - no block between the two players (the blocks check in `island_visit_owner`).
  - **`pick_missions(p_user uuid, p_period text) returns table (template_id text, slot text, subject_id text, island_id text, target int)`** (internal, volatile). It returns exactly 3 rows, one per slot, following the spec's "Choosing" rules:
    - a subject from `topics_for` subjects at random;
    - an island at random: battled on recently for the recent slot, not battled on for the new slot;
    - with no recent play, the recent slot is `d_defeat_3` / `w_defeat_12`;
    - `w_story_3`'s target is `least(3, quests left)`.
  - **`ensure_missions(p_user)`**, re-created from `20261120100001_festival_missions.sql`:
    - first `pg_advisory_xact_lock(hashtext('missions:' || p_user::text))`;
    - for daily and for weekly: when no `player_missions` row with a `pool is not null` template exists for that period start, insert `pick_missions`' rows;
    - `d_returning_3` and festival missions as before.
  - **`my_missions()`**, re-created: each row adds:
    - `slot`;
    - `island`;
    - `swapped` (`swapped_at is not null`);
    - `can_swap`: a daily row with `slot` not null, not completed or claimed, no swap yet in the player's local day, and (`slot <> 'learning'` or the other learning template is doable).

- [ ] **Step 1: Write the failing tests**

`tests/sql/missions-ok.sql` (pattern in Global Constraints). On the newest test account, it reports `ok=<all true>` and each count:
- **one per slot:** 60 calls of `pick_missions(u, 'daily')` and 60 of `'weekly'`:
  - always 3 rows, slots `{learning, recent, new}`, 3 distinct templates;
  - the learning row's template has `pool = 'learning'` and the others `'activity'`;
  - each row's `mission_doable` is true.
- **story:**
  - with every `story_quests` row marked completed for the user, `w_story_3` never appears in 60 weekly picks;
  - with one quest left, when it appears its target is 1.
- **visit:**
  - with no friendships, `d_visit_1` never appears in 60 daily picks;
  - after inserting a friendship with another adult test account whose island is open, `mission_doable(u, 'd_visit_1')` is true.
- **subjects with questions:** every `d_subject_5` / `w_subject_25` row's `subject_id` is a subject in `topics_for(u)`.
- **subject fallback:** with `academic_profiles.subject_ids = '{}'`, the learning row is always `d_correct_10`.
- **island:** every `d_island_2` / `w_island_8` row names an island with monsters.
- **story counting:** a `w_story_3` row inserted for this week goes from progress 0 to 1 after `bump_missions(u, 'story_quest', null)`.

`tests/rls/missions.test.ts` changes:
- **"gives every player 3 daily and 3 weekly missions, one per slot":** replaces the fixed-template test. For each period:
  - exactly 3 rows without `festival` and not `d_returning_3`;
  - slots `learning`, `recent`, `new`;
  - the recent slot is `d_defeat_3` / `w_defeat_12`;
  - all at progress 0.
- **The counting test** uses the daily learning mission (whatever its template), with targets 10 or 5, both counting right mathematics answers; `d_defeat_3` progress > 0; the weekly learning progress 10. Claim once, then "already claimed".
- **"two calls at once give one set":** a fresh guest, `Promise.all` of 4 `my_missions` → each has exactly 3 regular daily rows with the same ids.
- **"release day keeps the old set":** done in `missions-ok.sql` instead (insert `d_correct_10`, `d_defeat_3`, `d_subject_5` rows with `slot` null for today, then `ensure_missions` → still 3 regular daily rows).
- **Remove "finishing a story quest counts towards the weekly story mission"** (moved to SQL, ruling above).

- [ ] **Step 2: Run them to see them fail**

Run:
- `npx supabase db query --remote --yes -f tests/sql/missions-ok.sql`
- `npx vitest run --config vitest.rls.config.ts tests/rls/missions.test.ts`

Expected: errors and failures (`pick_missions` doesn't exist; no `slot`).

- [ ] **Step 3: Write the migration and push it**

Run: `npx supabase db push --remote --yes`

- [ ] **Step 4: Run the tests and their neighbours**

Run:
- `missions-ok.sql`, expecting `ok=t`;
- the `missions`, `returning`, `festivals` and `story` server tests;
- `security-ok.sql`, expecting `problems: 0`.

Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261206100000_mission_rotation.sql tests/sql/missions-ok.sql tests/rls/missions.test.ts
git commit -m "feat(missions): a larger pool, and three missions a period chosen per player: learning, recent and new"
```

### Task 2: Island and visit counting, and the swap (server)

**Files:**
- Create: `supabase/migrations/20261206100100_mission_swap.sql`
- Modify: `tests/sql/missions-ok.sql`, `tests/rls/missions.test.ts`

**Interfaces:**
- Consumes: Task 1's columns, `pick_missions`, `mission_doable`, `my_missions` row shape.
- Produces:
  - **`bump_missions(p_user, p_kind, p_subject)`**, re-created from `20261116012700_missions_streaks.sql`: also requires `(p_kind <> 'defeat_island' or m.island_id = p_subject)`.
  - **`answer_question`**, re-created from `20261205120100_answer_topic.sql`: after `after_answer`, when `v_enc.status = 'won'`, it also bumps `defeat_island` with the monster's `island_id`. Nothing else changes.
  - **`visit_island(p_code)`**, re-created from `20261130120001_production_unlocks_visits.sql`, now volatile: when the owner isn't the caller and the two have a `friendships` row, it bumps `visit_friend`. Its result is unchanged.
  - **`swap_mission(p_id uuid) returns jsonb`**, granted to `authenticated`. It returns the swapped row in `my_missions`' shape. Errors, all `P0001` unless noted:
    - another player's mission: "Mission not found" (`P0002`);
    - a weekly, festival or revision mission, or an old-style one (`slot` null): "Only today's missions can be swapped";
    - finished or claimed: "Finished missions can't be swapped";
    - a swap already made in the player's local day: "One swap a day";
    - no other candidate: "Nothing to swap to".
  - It picks a random doable candidate (the swap rules under Rulings), with a fresh subject or island as `pick_missions` would. It updates the row in place: template, target, subject or island, `progress` 0, `swapped_from` set to the old template, `swapped_at` now.

- [ ] **Step 1: Write the failing tests**

`missions-ok.sql` adds:
- **island counting:**
  - a `d_island_2` row on `science_island` for today;
  - `bump_missions(u, 'defeat_island', 'greenhaven')` leaves progress 0;
  - `bump_missions(u, 'defeat_island', 'science_island')` makes it 1.
- **visit counting:** acting as u (the `request.jwt.claims` setting), with a friendship and an open island for the other account and a `d_visit_1` row for today, `visit_island(<their code>)` makes progress 1. Visiting u's own island counts nothing.
- **nothing to swap to:**
  - with `subject_ids = '{}'` and today's learning row `d_correct_10`, `swap_mission` on it raises "Nothing to swap to";
  - `my_missions` shows `can_swap` false for that row.
- **the player's own day:**
  - after one swap, a second is refused with "One swap a day";
  - the swaps run with the account's `user_settings.timezone` set to `Pacific/Pago_Pago` (UTC−11). Changing it to `Pacific/Kiritimati` (UTC+14) always moves `local_today` one day on; then `ensure_missions` makes a fresh set whose `can_swap` is true.

`missions.test.ts` adds:
- **"one swap a day, within the slot, never back to the same mission":**
  - swap the `new` mission: the result has `slot: 'new'`, a different `template_id`, progress 0 and `swapped: true`;
  - `my_missions` has no other row with that template;
  - swapping the `recent` mission is refused with /One swap a day/;
  - the swapped row's `can_swap` is false.
- **"a weekly mission can't be swapped":** /Only today/.
- **"another player's mission can't be swapped":** /not found/.
- **"a finished mission can't be swapped":** the claimed learning mission from the counting test is refused with /Finished/. Order the tests so the swap test runs on a fresh account (`other`), whose missions are untouched.

- [ ] **Step 2: Run them to see them fail**

Expected: `swap_mission` doesn't exist, and the island and visit counts stay 0.

- [ ] **Step 3: Write the migration and push it**

- [ ] **Step 4: Run the tests and their neighbours**

Run:
- `missions-ok.sql`, expecting `ok=t`;
- the `missions`, `battles`, `visits`, `island` and `returning` server tests;
- `security-ok.sql`, expecting `problems: 0`.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261206100100_mission_swap.sql tests/sql/missions-ok.sql tests/rls/missions.test.ts
git commit -m "feat(missions): island and friend-visit missions count, and one swap a day"
```

### Task 3: The missions panel

**Files:**
- Modify: `src/features/missions/MissionsPanel.tsx`, `src/features/missions/MissionsPanel.test.tsx`, the 7 locale files
- Test: `tests/e2e/phone-fit.spec.ts` and `tests/e2e/a11y.spec.ts` (run, extend only if the Swap button isn't reached)

**Interfaces:**
- Consumes: `my_missions` rows with `slot`, `island`, `can_swap` and `swapped`; `swap_mission(p_id)` (Task 2).
- Produces: `Mission` gains `slot: 'learning' | 'recent' | 'new' | null; island: string | null; can_swap: boolean; swapped: boolean`.

**English copy:**

| Key | Text |
|---|---|
| `missions.d_island_2` | Defeat {{target}} monsters on {{island}} |
| `missions.w_island_8` | Defeat {{target}} monsters on {{island}} |
| `missions.d_harvest_5` | Harvest {{target}} times |
| `missions.w_harvest_25` | Harvest {{target}} times |
| `missions.d_lesson_1` | Finish a lesson in the Code Academy or the Language Hall |
| `missions.w_lesson_5` | Finish {{target}} lessons |
| `missions.d_visit_1` | Visit a friend's island |
| `missions.w_subject_25` | Answer {{target}} {{subject}} questions correctly |
| `missions.swap` | Swap |
| `missions.swapLabel` | Swap "{{mission}}" for another mission |
| `missions.swapped` | Swapped. One swap a day. |
| `missions.swapFailed` | Couldn't swap that mission. Please try again. |

`{{island}}` is `regions.<id>.name`.

- [ ] **Step 1: Write the failing tests** (`MissionsPanel.test.tsx`, with the existing `supabase` mock extended to answer `swap_mission`):
- **"shows an island mission with the island's name":** a `d_island_2` row with `island: 'science_island'` → "Defeat 2 monsters on Science Island".
- **"a daily mission that can be swapped has a Swap button that swaps it":**
  - the button named `Swap "Defeat 3 monsters" for another mission` calls `swap_mission` with the row id;
  - "Swapped. One swap a day." then shows.
- **"no Swap button when can_swap is false"** (a finished mission, or after the day's swap).
- **"a failed swap says so":** the mock returns an error → `missions.swapFailed` text, no crash.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/features/missions/`

- [ ] **Step 3: Build the button and copy**

- The Swap button sits beside the mission's progress: an icon and the word on wide screens, the icon only (with its label) under `short:`.
- After a swap, invalidate `['missions', uid]`.

- [ ] **Step 4: Run the unit tests, types and the phone sizes**

Run:
- `npx vitest run src/features/missions/ src/i18n/` and `npx tsc -b`;
- `npx playwright test tests/e2e/phone-fit.spec.ts tests/e2e/landscape.spec.ts tests/e2e/a11y.spec.ts --project=online`.

Expected: pass. The Journal's missions and the lobby's Missions sheet are already covered.

- [ ] **Step 5: Commit**

```bash
git add src/features/missions/ src/i18n/locales/
git commit -m "feat(missions): Swap button and copy for the new missions"
```

### Task 4: Measuring it in /admin

**Files:**
- Create: `supabase/migrations/20261206100200_admin_stats_missions.sql`
- Modify: `src/features/admin/PlayerNumbers.tsx`, `src/features/admin/PlayerNumbers.test.tsx`, `tests/rls/stats.test.ts`

**Interfaces:**
- Server: `admin_stats(p_days)`, re-created from `20261205120500_admin_stats_focus.sql`, adds:
  - per day: `missions_given` and `missions_done` (daily `player_missions` rows of real players whose template has `pool is not null`, with that `period_start`, and those with `completed_at`);
  - top level: `variety: { players, average }`. Over the last 7 days, for real players with any activity, the average count of distinct kinds among battle, harvest, lesson and story (as in `recent_activities`), rounded to 1 decimal.
- UI:
  - columns "Missions done" showing `done of given`;
  - a line "Kinds of activity per player this week: {average} ({players} players)", or "none yet".

- [ ] **Step 1: Write the failing tests**
- **`stats.test.ts`,** in the existing unmarked-guest test, after `note_play`:
  - the guest calls `my_missions`;
  - today's `missions_given` is the earlier value + 3;
  - `variety.players` ≥ 0 and `variety.average` is a number.
- **`PlayerNumbers.test.tsx`:** "shows missions done and weekly variety".

- [ ] **Step 2: Run them to see them fail**

- [ ] **Step 3: Migration, push and the columns**

- [ ] **Step 4: Run the tests**

Run: `npx vitest run src/features/admin/` and `npx vitest run --config vitest.rls.config.ts tests/rls/stats.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261206100200_admin_stats_missions.sql src/features/admin/ tests/rls/stats.test.ts
git commit -m "feat(admin): mission completion and weekly variety"
```

### Task 5: Economy, streak wording, decision, docs and the full check

**Files:**
- Create: `docs/REWARD_ECONOMY.md`, which replaces `docs/ECONOMY-REVIEW-2026-11-30.md` (`git mv`, then rewrite). Fix every link to the old name.
- Modify:
  - `docs/decisions.md` (#92: mission rotation and the swap);
  - `docs/TECHNICAL_ARCHITECTURE.md` (the new functions);
  - `docs/CHANGELOG.md`, `docs/TRACKER.md`, `docs/IMPROVEMENT_ROADMAP.md` (Phase 3 statuses), `docs/TESTING_REPORT.md` (a Phase 3 section);
  - the 7 locale files only if the streak check finds a line to change.

- [ ] **Step 1: Recheck the economy from the live database** with one SQL file in the scratchpad. It reads:
  - every `mission_templates` reward;
  - `level_unlocks`;
  - shop prices;
  - production building costs;
  - boss, lesson, story and chest rewards.

  `REWARD_ECONOMY.md` keeps the old review's tables and findings, updated:
  - missions (75–80 XP a day, about 300 a week);
  - festival tokens;
  - duel practice pays nothing;
  - production buildings;
  - the level-5 step.

- [ ] **Step 2: Check the streak copy.**

  Check every `missions.streak*`, `restAvailable`, `shield*`, `weekLabel`, `monthComeback`, `viewWeek` and `viewCount` string against the four rules in the spec:
  - no loss message;
  - shields automatic and never sold;
  - the number can be switched off;
  - a weekly view.

  Record the check line by line in `REWARD_ECONOMY.md` ("Healthy engagement"). Reword in all 7 locales any line that breaks a rule.

- [ ] **Step 3: Write the docs, then run the full check**

Run:
- `npm test`, `npm run build`, `npm run build:pages` then `npm run check:pages`;
- `npx playwright test --project=offline --project=site`;
- every `tests/rls` file and every online browser spec, one at a time (the batch runner, started as its own process so a session end doesn't stop it);
- `security-ok.sql`, `focus-ok.sql` and `missions-ok.sql`.

Expected: all pass, `problems: 0`, `ok=t` twice.

- [ ] **Step 4: Commit**

```bash
git add docs/
git commit -m "docs: reward economy, decision #92, Phase 3 tracker, changelog and testing report"
```
