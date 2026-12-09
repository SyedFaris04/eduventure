# Class Challenges Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A teacher sets a class challenge (everyone's challenge or a class goal) in about two minutes; the class sees it
in the Event Hub, earns it with right answers, and claims a capped reward.

**Architecture:** A class challenge is an event with `kind = 'class'` and a `class_id`, so it reuses event counting
(`event_contributions` via the answer trigger), the Event Hub, claims and goal text. Eligibility becomes "a member of
that (unarchived) class"; a `shared` objective counts the class's contributions together. Teachers start, end and read
a challenge through three new functions; the Teacher page gets a small card.

**Tech Stack:** React 19, TypeScript 7, Tailwind 4 (`short:`), TanStack Query v5, i18next (7 locales), Supabase
(Postgres `security definer` functions), vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-09-class-challenges-design.md`

## Global Constraints

- Rewards only through `security definer` functions with `set search_path = ''`; `anon` executes nothing; helpers that
  take a `p_user` are not executable by `authenticated`; every change a new migration (never edit an applied one).
- No teacher free text in a challenge: names and goals are written by the game in 7 locales (en ms es fr ar ja zh).
- Students never see classmates' names or individual progress; teachers see only their own class's members.
- Phones sideways: 740 × 360, 640 × 300, 844 × 390, no page scrolling, axe clean.
- Tests run on the live project: the owner's admin account (`.env.test.local`) plays the teacher and the parent;
  guests are limited per hour; anything that needs faked answers or times runs in a rolled-back SQL check.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

### Fixed values

| Thing | Value |
|---|---|
| Kinds (`p_kind`) | `'each'` (everyone's challenge), `'together'` (class goal) |
| Targets | each 5–50 (default 15); together 10–2000 (default max(10, 10 × students)) |
| Length (`p_days`) | 3, 7 or 14 (default 7), starting now |
| Reward | 100 XP and 50 gold (`events.reward_xp/gold`) |
| Class goal share rule | at least 3 of the student's own right answers towards it |
| Weekly cap | one claimed `kind = 'class'` reward per student per 7 days (by `event_rewards.claimed_at`) |
| Event id | `'class_' || substr(md5(gen_random_uuid()::text), 1, 20)` |
| Stored names | `name_en 'Class challenge'`, `name_ms 'Cabaran kelas'`, `description_en 'A challenge from your teacher.'`, `description_ms 'Cabaran daripada guru kamu.'` (the app shows its own localized title) |
| Errors | `'Not your class'`, `'This class already has a challenge on'`, `'Choose 3, 7 or 14 days'`, `'Target out of range'`, `'Unknown subject or topic'`, `'Not your challenge'`, `'One class challenge reward a week'` |

## Review Focus

1. **A student in two classes, both with challenges finished the same week:** one reward only; the second card says
   when it can be claimed instead of offering Claim. (Task 1 SQL check, Task 3 unit test.)
2. **A student removed from the class (or whose parent removes it) mid-challenge:** counting stops, the card leaves the
   Hub, and Claim is refused even if they had finished. (Task 1 SQL check.)
3. **The teacher archives the class while a challenge is live:** the challenge stops counting and isn't shown to
   students. (Task 1 SQL check.)
4. **The teacher ends a challenge early:** students who had finished can still claim until 7 days after the early end;
   nothing counts after it. (Task 1 SQL check.)
5. **The teacher card at 640 × 300 with a long class name and 30 students:** no page scrolling. (Task 5 browser test.)

---

### Task 1: Class challenges in the event system (player side)

**Files:**
- Create: `supabase/migrations/20261209120000_class_challenges.sql`, `tests/sql/class-ok.sql`

**Interfaces:**
- Produces (schema): `events.kind` allows `'class'`; `events.class_id uuid references classes on delete cascade`,
  `check ((kind = 'class') = (class_id is not null))`; `event_objectives.shared boolean not null default false`.
- Produces (re-created): `event_eligible(p_user, e)` (adds: `e.kind = 'class' and e.published_at is not null` and the
  player is a member of `e.class_id` whose class isn't archived); `event_for_player(p_user, e, p_ms)` (adds for class
  events: `'kind': 'class'`, `'class_name'`, per objective `'shared'`, `'mine'` (own count), `'helpers'` (distinct
  contributors, shared only), shared `progress` = the class total, `complete` = every goal reached and, for shared, mine
  ≥ 3; `'claim_after'` = the time the weekly cap lifts when it blocks, with `can_claim` false; a class event requires
  `event_eligible` for `can_claim`); `claim_event_reward(p_event)` (allows `'class'`; refuses a non-member with
  `'Not your event'`; enforces the weekly cap with `'One class challenge reward a week'`); `my_events(p_lang)` (class
  events in `past`); `admin_events()` (leaves out `'class'`); `admin_save_event` refuses an id that is a class event.

- [ ] **Step 1: Write `tests/sql/class-ok.sql`** (the `lore-ok.sql` pattern: rolled back; the three newest test
  accounts made visible adults; a class owned by u1 inserted directly with u2 and u3 as members; class events and
  objectives inserted directly; answers inserted into `question_attempts`, which fires the event trigger). Checks:
  - a class event: u2 (member) is eligible, u4 (not a member) isn't; an archived class makes no one eligible;
  - `each`, target 5: u2's 5 different right answers in the subject complete it, a repeat or a wrong answer doesn't
    count, and answers dated before `starts_at` (by updating `created_at`) were never counted;
  - `together`, target 6, shared: u2 gives 5 and u3 gives 1 → class total 6, u2 complete, u3 not (mine < 3), `helpers` 2;
  - claim: u2 claims (100 XP, 50 gold); a second class event finished the same week shows `claim_after` and
    `can_claim` false, and its claim raises `One class challenge reward a week`;
  - removed from the class: u3 stops counting and its claim raises `Not your event`;
  - ended early: claims still allowed for the finished, nothing counts after `ended_early_at`;
  - `admin_events()` (as an admin) has no class event; `admin_save_event` on a class id is refused.
- [ ] **Step 2: Run it** — `npx supabase db query --remote --yes -f tests/sql/class-ok.sql`. Expected: an error (the
  `class_id` column doesn't exist).
- [ ] **Step 3: Write the migration** (re-create each function from its latest version: `event_eligible` from
  `20261207110000_expedition.sql`, `event_for_player` and `claim_event_reward` from `20261207100200_event_play.sql`,
  `my_events` from `20261207110200_expedition_play.sql`, `admin_events` and `admin_save_event` from
  `20261207100100_event_admin.sql`). Push.
- [ ] **Step 4: Run** the SQL check, `security-ok.sql` and `events-ok.sql`. Expected: `class-ok: ok=t`,
  `problems: 0`, `events-ok: ok=t`.
- [ ] **Step 5: Commit** — `feat(classes): class challenges in the event system`

### Task 2: Teachers start, end and read a challenge

**Files:**
- Create: `supabase/migrations/20261209120100_class_challenge_teacher.sql`, `tests/rls/classChallenge.test.ts`
- Modify: `supabase/migrations` — the same migration re-creates `admin_stats` (from `20261208100300_coop_stats.sql`)
  adding `'class_challenges': {started, finished_students}`

**Interfaces:**
- Consumes: Task 1's schema.
- Produces: `start_class_challenge(p_class uuid, p_kind text, p_subject text, p_topic text, p_target int, p_days int)
  returns jsonb` (the report below); `end_class_challenge(p_event text) returns void`;
  `class_challenge(p_class uuid) returns jsonb` = `null` or `{ id, kind: 'each'|'together', subject, topic, target,
  starts_at, ends_at, status, total, students: [{ student_id, name, progress, done }] }` (the live challenge, else the
  most recent; `progress` is each student's own count; `total` the class total; only current members).

- [ ] **Step 1: Write `tests/rls/classChallenge.test.ts`** (the `classes.test.ts` pattern: the admin account is the
  teacher and the parent, one child guest approved and joined; cleanup archives the class and removes the child):
  - a guest can't start one (`Not your class`); limits refused (target 4 → `Target out of range`, 6 days →
    `Choose 3, 7 or 14 days`, an unknown topic → `Unknown subject or topic`);
  - the teacher starts a `together` challenge in science (target 10, 7 days): the report shows it live with the child at
    progress 0; a second start → `This class already has a challenge on`;
  - the child's `my_events` shows the class event (`kind: 'class'`, `class_name`, shared objective, no classmates'
    names anywhere in the JSON);
  - the child answers one science question right in a battle (`answers.ts`): the report's total and the child's
    progress are 1;
  - `end_class_challenge` by the child → `Not your challenge`; by the teacher → status `ended`.
- [ ] **Step 2: Run it** — `npx vitest run --config vitest.rls.config.ts tests/rls/classChallenge.test.ts`. Expected:
  FAIL (functions missing).
- [ ] **Step 3: Write the migration** (`own_class` for the class checks; subject from `subjects`, topic must exist among
  that subject's questions; one live per class). Push. Re-run: PASS. Run `security-ok.sql`: `problems: 0`.
- [ ] **Step 4: Commit** — `feat(classes): teachers start, end and read a class challenge`

### Task 3: Class challenges in the Event Hub

**Files:**
- Modify: `src/features/events/eventsApi.ts` (types), `src/features/events/EventHub.tsx`, `EventHub.test.tsx`, the 7
  locales (`events.class` block: `title` "Class challenge · {{class}}", `classTotal` "Your class: {{n}} of {{target}}",
  `helpers` "{{n}} classmates have helped", `mine` "Your right answers: {{n}} (3 to share the reward)",
  `claimAfter` "One class reward a week: claim this one from {{date}}")

**Interfaces:**
- Consumes: Task 1's `event_for_player` fields.
- Produces: `GameEvent.kind` includes `'class'`; `GameEvent.class_name?: string`; `GameEvent.claim_after?: string`;
  `EventGoal.shared?: boolean`, `EventGoal.mine?: number`, `EventGoal.helpers?: number`.

- [ ] **Step 1: Write the failing tests** in `EventHub.test.tsx`: a class `each` event shows "Class challenge · 5 Bestari"
  and the goal text from `objectiveText`; a `together` event shows "Your class: 7 of 20", "4 classmates have helped" and
  "Your right answers: 2 (3 to share the reward)", and no names; a finished event with `claim_after` shows the
  claim-from line and no Claim button. Run `npx vitest run src/features/events` — Expected: FAIL.
- [ ] **Step 2: Implement** the types and the card (the existing challenge card with a class title and the shared bar);
  the words in 7 locales. Run — Expected: PASS.
- [ ] **Step 3: Commit** — `feat(classes): class challenges in the Event Hub`

### Task 4: The Teacher page card and Player numbers

**Files:**
- Create: `src/features/teacher/ClassChallenge.tsx`, `src/features/teacher/ClassChallenge.test.tsx`
- Modify: `src/features/teacher/TeacherPage.tsx` (`TeacherView` gains a `challenge?: ReactNode` slot shown under the
  class's quests; `TeacherPage` passes `<ClassChallenge classId={selected} students={…} />`),
  `src/features/admin/PlayerNumbers.tsx` (+ test: "Class challenges: {started} started · {finished} students finished"
  or "none yet"), the 7 locales (`teacher.challenge` block: kinds, subject, topic "any", target, length "3 days / 1 week
  / 2 weeks", Start, End now, live/ended, each student's line, class total, errors for the 7 server messages)

**Interfaces:**
- Consumes: Task 2's functions; the `quest_catalog` subjects and topics (already loaded on the page).

- [ ] **Step 1: Write the failing tests:** with no challenge the card shows the form (kind defaults to everyone's, target
  15; switching to class goal sets the default to max(10, 10 × students)); Start calls `start_class_challenge` with
  the chosen values; a live `together` report shows the class total and each student's share, and End now calls
  `end_class_challenge`; a server error shows its words; PlayerNumbers shows the class line. Run
  `npx vitest run src/features/teacher src/features/admin` — Expected: FAIL.
- [ ] **Step 2: Implement.** Run — Expected: PASS; `npx tsc -b` clean.
- [ ] **Step 3: Commit** — `feat(classes): the class challenge card on the Teacher page`

### Task 5: The browser test, docs and the full check

**Files:**
- Create: `tests/e2e/classChallenge.spec.ts`
- Modify: `playwright.config.ts` (online `testMatch`), docs: `docs/decisions.md` (#97), `docs/TRACKER.md`,
  `docs/CHANGELOG.md`, `docs/IMPROVEMENT_ROADMAP.md` (Phase 8 built), `docs/PRODUCT_AUDIT.md`,
  `docs/REWARD_ECONOMY.md` (the class challenge row and the weekly cap), `docs/TECHNICAL_ARCHITECTURE.md`,
  `docs/TESTING_REPORT.md`

- [ ] **Step 1: Write the browser test:** the admin account signs in (as `events.spec.ts`), makes a class with a long
  name, and a new teen player (approved as in `coop.spec.ts`) joins by code; the teacher starts a class goal; the
  student wins a battle on Greenhaven with a right answer and sees the class total move in the Event Hub; the Teacher
  page card (with 30 stand-in students via `page.route` on `class_challenge`) and the Event Hub card fit 740 × 360,
  640 × 300 and 844 × 390 with no page scrolling and pass axe. Cleanup ends the challenge, archives the class and
  removes the child.
- [ ] **Step 2: Run it** — `npx playwright test tests/e2e/classChallenge.spec.ts --project=online`. Expected:
  `1 passed`.
- [ ] **Step 3: Docs:** decision #97 (the spec's calls); the reward economy's weekly cap.
- [ ] **Step 4: The full check:** `npx tsc -b`, `npx vitest run`, `npm run build`, `npm run build:pages`,
  `npm run check:pages`; every server and online browser test file one at a time (the batch runner, `classChallenge`
  added to its list), with no other runs alongside; `npm run test:e2e:mp`; the offline and website tests; the SQL
  checks `class-ok`, `security-ok` (`problems: 0`), `events-ok`, `lore-ok`, `party-ok`, `coop-ok`, `missions-ok`,
  `focus-ok`. Expected: all pass. Anything that fails is fixed or reported, not merged.
- [ ] **Step 5: Commit** — `test(classes): the browser test, phone fit, docs`
