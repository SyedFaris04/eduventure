# Phase 2 Educational Intelligence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** After every battle and lesson the player sees what they learned and one suggested next step that leads back into the world; duels count as practice; the skill tree shows how topics connect; parents and teachers see mastery levels.

**Architecture:** The learning rules (six levels in `mastery.ts`, topic order in `skillTree.ts`, the new `nextActivity`) stay in the app (decision #89). The server only does what must be trusted: the topics open to a player, the focus topic and its 4× boost in `pick_question`, the duel practice limit, and handing mastery rows to the player's parent or teacher.

**Tech Stack:** React 19, TypeScript 7 (`npx tsc -b`), Tailwind 4 (`short:` variant), TanStack Query, i18next (7 locales), Supabase Postgres (security definer functions, RLS, pg_cron), vitest (unit, and `vitest.rls.config.ts` against the live project), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-05-learning-intelligence-design.md`

## Global Constraints

- Work in `C:\dev\eduventure` (`cd /c/dev/eduventure` in every shell; the Bash cwd resets) on branch `phase2-learning`.
- Rewards only through `security definer` functions; every DB change is a migration in `supabase/migrations/`; no fake data (empty states instead); rules enforced on the server; every button works.
- Every new string exists in all 7 locales (`src/i18n/locales/{en,ms,es,ar,zh,fr,ja}.json`; a parity test checks). Staff-only `/admin` text stays English, as it is now.
- Every new or changed screen fits 740 × 360, 640 × 300 and 844 × 390 without page scrolling (pages, not scroll: `Paged`, `FitToScreen`) and passes the axe check.
- Server tests for every new and changed function. `npx supabase db query --remote --yes -f tests/sql/security-ok.sql` stays at `problems: 0`: internal functions that take a player id (`p_user`, `p_child`…) are revoked from `public, anon, authenticated`.
- Test sign-ins pass `{ options: { data: { test: true } } }` (decision #84).
- Migrations go to the live project with `npx supabase db push --remote --yes` before their server test runs. Name them with the next free timestamp after `20261205110001`, in task order.
- Run server tests one file at a time: `npx vitest run --config vitest.rls.config.ts tests/rls/<file>.test.ts` (guest sign-in limit).
- Focus: boost 4×; with a teacher quest on the same topic the larger applies (`greatest`), not the product; ends at the end of the player's local day or after 5 answers on the topic since it was set; `set_focus` at most 20 calls a day per player.
- Duel practice: once per (player, question, player's local day); no XP, gold, arena rating, missions, streak days or pet growth; `after_answer` is not called.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Rulings on spec gaps (made while planning)

- `child_report` already returns a `topics` key (TP levels, used by the parent page). The new list of topics open to the child is returned as **`available`**, not `topics`.
- The tree's **Focus on this** sets a focus on a topic the player picked, which is none of the four suggestion reasons. `set_focus` also accepts reason **`chosen`**. It counts in `followed`, not in `returned_weak`.
- Showing "while a focus is active" needs the current focus, so the server adds **`my_focus()`**.
- Rule 3 and rule 4 walk subjects **most practised first** (total attempts, then name), the same order My learning's tree opens on.

## Review Focus

1. A student's character name that starts with `=`, `+`, `-` or `@` in the CSV opens as a formula in a spreadsheet. The cell must be prefixed with `'`. (Test in Task 8.)
2. A player whose subjects have no skill-tree paths (History, Malay) still gets a suggestion from rules 1, 2 and 4, never nothing. (Test in Task 1.)
3. A player who changes their level or subjects after setting a focus must not keep boosting a topic no longer open to them: `my_focus()` returns `null`. (Test in Task 2.)
4. The focus ends at the end of the **player's** day (their time zone), not at UTC midnight. (Test in Task 2.)
5. A battle that ends while the mastery rows can't be fetched (offline, error) still shows "x of y right" without level lines, and doesn't crash. (Test in Task 4.)

---

### Task 1: The learning rules in the app (links between paths, and the next best activity)

**Files:**
- Modify: `src/features/learning/mastery.ts` (`Path` gains `after?: string[]`)
- Modify: `src/features/learning/skillTree.ts` (add `after` links)
- Create: `src/features/learning/next.ts`
- Test: `src/features/learning/next.test.ts`, `src/features/learning/skillTree.test.ts`

**Interfaces:**
- Produces:
  - `type Path = { id: string; topics: string[]; after?: string[] }`
  - `type AvailableTopic = { subject: string; topic: string; island: string; questions: number; objectives: string[] }`
  - `type Reason = 'due' | 'weakest' | 'next' | 'new'`
  - `type Suggestion = { subject: string; topic: string; island: string; reason: Reason; detail: { days?: number; right?: number; tried?: number; path?: string; after?: string } }`
  - `function nextActivity(a: { rows: TopicRow[]; topics: AvailableTopic[]; tree?: Record<string, Path[]>; now?: Date }): Suggestion | null` (`tree` defaults to `SKILL_TREE`)

- [ ] **Step 1: Write the failing tests**

`skillTree.test.ts`:
- `every 'after' names a path in the same subject`;
- `no path comes after itself, directly or through others` (a depth-first walk per subject finds no cycle).

`next.test.ts`: use these helpers and `now = new Date('2026-12-05T00:00:00Z')`.

```ts
const row = (subject_id: string, topic: string, attempts: number, correct: number, o: Partial<TopicRow> = {}): TopicRow =>
  ({ subject_id, topic, attempts, correct, mastery: (correct + 1) / (attempts + 2), strength_days: 1, due_at: '2099-01-01T00:00:00Z', last_seen: '2026-12-01T00:00:00Z', ...o })
const open = (subject: string, ...topics: string[]): AvailableTopic[] => topics.map((topic) => ({ subject, topic, island: 'mathematics_mountains', questions: 5, objectives: [] }))
```

The test cases:
- `a due revision comes first, the most overdue one`:
  - rows: Decimals `due_at 2026-12-01`, last seen 2026-12-01; Fractions `due_at 2026-12-03`; Addition 5 tries, 1 right;
  - expect `{ topic: 'Decimals', reason: 'due', detail: { days: 4 } }`.
- `then the weakest topic at Learning level`:
  - rows: Addition 5 tries, 1 right; Subtraction 4 tries, 2 right; nothing due;
  - expect `{ topic: 'Addition', reason: 'weakest', detail: { right: 1, tried: 5 } }`.
- `then the next topic in its path once the one before is Improving`:
  - rows: Place value 4 tries, 3 right (Improving);
  - expect `{ topic: 'Addition', reason: 'next', detail: { path: 'number', after: 'Place value' } }`.
- `then something new: a first topic whose earlier paths are started`:
  - no rows, `open('mathematics', 'Place value', 'Fractions')` → `'Place value'` with reason `'new'`;
  - with a Place value row (1 try), and Fractions open while Addition is not → `'Fractions'` with reason `'new'` (number is started).
- `never offers a topic that is not open at the player's level`:
  - Integration due, but not in `topics` → not `'Integration'`.
- `subjects without a skill tree still get a suggestion`:
  - `open('history', 'Melaka Sultanate')`, no rows → `{ topic: 'Melaka Sultanate', reason: 'new' }`.
- `null when nothing is open`:
  - `topics: []` → `null`.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/features/learning/next.test.ts src/features/learning/skillTree.test.ts`
Expected: FAIL (`next.ts` doesn't exist; no `after` links).

- [ ] **Step 3: Add `after` links and `nextActivity`**
- **Links** in `skillTree.ts`, in usual school order. At least:
  - mathematics: `fractions`, `algebra`, `geometry` after `number`; `data` after `fractions`; `calculus` after `algebra`;
  - science: `plants` after `life`; `forces` after `matter`;
  - biology: `genes` after `cells`.
- **`nextActivity`** applies the spec's rules in order, considering only topics in `topics`. Subjects are walked most practised first (total attempts, then name).
  1. `due`: `attempts > 0` and `due_at <= now`, smallest `due_at`. `days` = whole days since `last_seen`.
  2. `weakest`: `masteryLevel === 'learning'`, lowest `mastery`.
  3. `next`: index > 0 in a path, the topic's level is `not_started` or `exploring`, and the previous topic is `improving` or better.
  4. `new`, first match of:
     - (a) a path's first topic, never tried, when every `after` path has a topic with `attempts > 0`;
     - (b) any open topic never tried, in `topics` order.
  - `island` comes from the matching `AvailableTopic`.

- [ ] **Step 4: Run the tests and the learning folder**

Run: `npx vitest run src/features/learning/`
Expected: PASS, including the existing `mastery.test.ts` and `LearningView.test.tsx`.

- [ ] **Step 5: Commit**

```bash
git add src/features/learning/
git commit -m "feat(learning): links between skill-tree paths, and the next best activity rules"
```

### Task 2: The focus topic on the server

**Files:**
- Create: `supabase/migrations/<ts>_learning_focus.sql`
- Test: `tests/rls/focus.test.ts`

**Interfaces:**
- Produces, all `security definer`, `set search_path = ''`:
  - `topics_for(p_user uuid) returns jsonb` (**internal**): an array of `{subject, topic, island, questions, objectives}`, sorted by subject then topic. It covers topics with a question open to the player, using the same filter as `pick_question`: the player's level in `q.level_ids`, `q.subject_id` in the player's `academic_profiles.subject_ids`, and `question_open_to(p_user, q.status, q.level_ids)`. `island` = `topic_island(subject)`; `objectives` = up to 3 distinct `questions.objective`.
  - `my_topics() returns jsonb`: `topics_for(auth.uid())`. Granted to `authenticated`.
  - Table `learning_focus(id bigint identity pk, user_id uuid → auth.users on delete cascade, subject_id text, topic text, reason text check in ('due','weakest','next','new','chosen'), set_at timestamptz default now(), expires_at timestamptz)`. RLS on, no policies, revoked from `anon, authenticated`. Index on `(user_id, set_at desc)`.
  - `set_focus(p_subject text, p_topic text, p_reason text) returns jsonb`. It returns `{subject, topic, reason, island, expires_at, left: 5}`. Errors:
    - `42501` when not signed in;
    - `P0001` 'That topic is not open to you';
    - `P0001` 'Too many focus changes today' on the 21st call in the player's local day.
  - `expires_at` = the start of the player's next local day (`local_today(uid) + 1`, at the time zone in `user_settings`, else UTC).
  - `my_focus() returns jsonb`: the newest unexpired row as `{subject, topic, reason, island, expires_at, left}`, or `null`. `left` = 5 − answers (in `question_attempts` joined to `questions`) on that subject and topic since `set_at`. It is also `null` when `left <= 0` or the topic is no longer in `topics_for`.
  - `focus_boost(p_user uuid, p_subject text, p_topic text) returns numeric` (**internal**): 4 when it matches the current focus, as `my_focus` defines it, otherwise 1.
  - `learning_boost(p_user uuid, p_subject text, p_topic text) returns numeric` (**internal**): `greatest(quest_boost(...), focus_boost(...))`.
  - `pick_question(p_user, p_monster, p_returning)`: re-created from its latest version (`20261118120000_teacher_mode.sql`), with `quest_boost(...)` replaced by `learning_boost(...)` in the weight. Nothing else changes.

- [ ] **Step 1: Write the failing server test**

`tests/rls/focus.test.ts`: one guest (`test: true`).
- **Setup:** `set_birth_year(2000)`; insert `academic_profiles { level_id: 'primary', country_code: 'MY', curriculum_id: 'international', language: 'en', subject_ids: ['programming'], goals: [], difficulty: 3 }`.
- **The cases, in order:**
  - `my_topics lists the one programming topic open at primary, with its island and objectives`: length 1; `subject` `'programming'`; `island` `'technology_city'`; `objectives.length` between 1 and 3.
  - `a topic outside the player's subjects or level is refused`: `set_focus('mathematics', 'Fractions', 'chosen')` errors with /not open to you/.
  - `an unknown reason is refused`.
  - `the focus ends at the end of the player's own day`:
    - upsert `user_settings { user_id, timezone: 'Pacific/Kiritimati' }`;
    - `set_focus(<the topic>, 'new')` → `left: 5`;
    - `expires_at` is at most 24 h away, and its time in `Pacific/Kiritimati` (`Intl.DateTimeFormat` `hourCycle: 'h23'`) is `'00:00'`.
  - `the focus counts down with answers on its topic and ends after 5`:
    - win 5 answers with `start_encounter('sproutling')` and the right answer (`rightAnswer` from `tests/rls/answers.ts`), waiting 1600 ms before each;
    - `my_focus().left` is 4 after the first;
    - `my_focus()` is `null` after the fifth.
  - `changing subjects drops a focus that is no longer open`:
    - `set_focus` again, then update `academic_profiles.subject_ids` to `['mathematics']`;
    - `my_focus()` is `null`;
    - set the subjects back.
  - `a 21st focus change in a day is refused`. The limit counts focus rows set in the player's local day; refused calls don't count. Call `set_focus` until it errors with /Too many/. Exactly 20 calls in this file must have succeeded, counting the earlier ones.
  - `internal helpers can't be called by players`: `rpc('topics_for', { p_user })` and `rpc('focus_boost', …)` both error.

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run --config vitest.rls.config.ts tests/rls/focus.test.ts`
Expected: FAIL (functions don't exist).

- [ ] **Step 3: Write the migration and push it**

Run: `npx supabase db push --remote --yes`
Expected: the migration applies.

- [ ] **Step 4: Run the server tests and the security check**

Run, one at a time:
- `npx vitest run --config vitest.rls.config.ts tests/rls/focus.test.ts`
- the same for `tests/rls/difficulty.test.ts`
- the same for `tests/rls/classes.test.ts`
- `npx supabase db query --remote --yes -f tests/sql/security-ok.sql`

Expected: all pass; `problems: 0`.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/*_learning_focus.sql tests/rls/focus.test.ts
git commit -m "feat(learning): focus topic on the server: topics open to a player, set_focus, my_focus, 4x boost in battles"
```

### Task 3: The suggestion card on Home, the phone lobby and My learning

**Files:**
- Create: `src/features/learning/focusApi.ts`, `src/features/learning/useNextActivity.ts`, `src/features/learning/NextActivityCard.tsx`
- Modify: `src/features/home/HomePage.tsx` (under the Enter the World link), `src/features/home/HomeLobby.tsx` (in the right column, under Enter the World), `src/features/learning/LearningPage.tsx` (above `LearningView`)
- Modify: the 7 locale files
- Test: `src/features/learning/NextActivityCard.test.tsx`; extend `tests/e2e/phone-fit.spec.ts`

**Interfaces:**
- Consumes: `nextActivity`, `AvailableTopic`, `Suggestion` (Task 1); `my_topics`, `my_focus`, `set_focus` (Task 2).
- Produces:
  - `type Focus = { subject: string; topic: string; reason: Reason | 'chosen'; island: string; expires_at: string; left: number }`
  - `setFocus(subject: string, topic: string, reason: Reason | 'chosen'): Promise<Focus>` in `focusApi.ts`
  - `myFocusKey(uid)` = `['my-focus', uid]`, `myTopicsKey(uid)` = `['my-topics', uid]`
  - `useNextActivity(uid: string | undefined): { suggestion: Suggestion | null; focus: Focus | null; isPending: boolean }`. It reads `topic_mastery` under the existing key `['mastery-levels', uid]`, plus `my_topics` and `my_focus`.
  - `NextActivityCard({ uid, travel = true, compact = false }: { uid: string | undefined; travel?: boolean; compact?: boolean })`:
    - `travel`: **Go there** → `setFocus` → `setPlace(island as PlaceId)` → `navigate('/world')`;
    - otherwise **Focus on this** → `setFocus`, then invalidate `myFocusKey`.

**English copy** (`learning.next.*`):

| Key | Text |
|---|---|
| `title` | Next for you |
| `reason.due` | Due for revision: last practised {{days}} days ago |
| `reason.weakest` | Your weakest topic: {{right}} of {{tried}} right |
| `reason.next` | Next in your path, after {{after}} |
| `reason.new` | Something new to try |
| `go` | Go there |
| `focus` | Focus on this |
| `focusing` | Focus: {{topic}}, on {{island}} |
| `empty` | Win a battle to see what to learn next |

`{{island}}` uses the existing place-name keys.

- [ ] **Step 1: Write the failing tests**

`NextActivityCard.test.tsx` (mock `useNextActivity` and `setFocus`, wrap in `MemoryRouter`):
- `shows the topic, the reason in words and Go there`.
- `Go there sets the focus, travels to the island and opens the world`:
  - `setFocus('mathematics', 'Fractions', 'weakest')` is called;
  - `usePlace.getState().place` is `'mathematics_mountains'`;
  - the route is `/world`.
- `in the world it only sets the focus`: `travel={false}` shows **Focus on this**, and the place is unchanged.
- `an active focus is shown instead of the button`: with focus Fractions → "Focus: Fractions, on Mathematics Mountains".
- `the empty state when there is nothing to suggest`.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/features/learning/NextActivityCard.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Build the api, hook and card, and place them**

Use `Button`, `Panel` and `buttonClasses` from `src/components/ui`. Errors from `setFocus` show as a short alert line, never a crash.

- [ ] **Step 4: Unit tests, types, and the phone sizes**

- Run: `npx vitest run src/features/learning/ src/features/home/` then `npx tsc -b`.
- In `phone-fit.spec.ts`'s signed-in test:
  - route `**/rest/v1/rpc/my_topics*` and `**/rest/v1/rpc/my_focus*` with stand-in data, next to the existing `topic_mastery` route;
  - the existing `home` and `my learning` `expectFits` calls then cover the card.
- Run: `npx playwright test tests/e2e/phone-fit.spec.ts tests/e2e/landscape.spec.ts --project=online`

Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/features/learning/ src/features/home/ src/i18n/locales/ tests/e2e/phone-fit.spec.ts
git commit -m "feat(learning): next best activity card on Home, the phone lobby and My learning"
```

### Task 4: The learning summary after battles and lessons

**Files:**
- Create: `supabase/migrations/<ts>_answer_topic.sql`
- Create: `src/features/battle/summary.ts`, `src/features/battle/BattleSummary.tsx`
- Modify: `src/features/battle/battleApi.ts` (`AnswerResult` gains `subject: string; topic: string`), `src/features/battle/BattlePanel.tsx`, `src/features/academy/LessonPlayer.tsx` (the `Done` screen)
- Modify: the 7 locale files
- Test: `src/features/battle/summary.test.ts`; extend `tests/rls/battles.test.ts` and `tests/e2e/world.spec.ts`

**Interfaces:**
- Consumes: `masteryLevel`, `TopicRow`, `Level` (`mastery.ts`); `NextActivityCard` (Task 3), used with `travel={false} compact`.
- Produces:
  - `type Answered = { subject: string; topic: string; correct: boolean }`
  - `battleSummary(answers: Answered[], before: TopicRow[] | null, after: TopicRow[] | null): { right: number; total: number; topics: { subject: string; topic: string; right: number; tried: number; level: Level | null; rose: boolean }[]; revise: string | null }`
    - `topics`: up to 3, in first-answered order;
    - `level` is `null` when `after` is `null`;
    - `rose`: `LEVELS.indexOf(after) > LEVELS.indexOf(before)`;
    - `revise`: the topic of the first wrong answer.
- Server: `answer_question` is re-created from its latest version (`20261119090000_teach_your_pet.sql`), with `'subject', v_q.subject_id, 'topic', v_q.topic` added to the returned object. Nothing else changes.

**English copy:**

| Key | Text |
|---|---|
| `battle.summary.right` | {{right}} of {{total}} right |
| `battle.summary.rose` | ↑ {{level}} |
| `battle.summary.revise` | Revise: {{topic}} |
| `academy.firstTry` | {{right}} of {{total}} steps right first time |

- [ ] **Step 1: Write the failing tests**
- `summary.test.ts`:
  - `counts right answers and lists up to three topics in the order met`;
  - `marks a topic whose level went up`: before Fractions 2 tries; after 3 tries, 3 right → `rose: true`, `level: 'improving'`;
  - `names the first wrong answer's topic to revise`;
  - `without mastery rows it still counts, with no levels`: `before` and `after` `null` → `right`/`total` correct, every `level` `null`, `rose` `false`.
- `battles.test.ts`: add `an answer says which subject and topic it was`. The result has non-empty `subject` and `topic`, and it matches the question's subject.
- `world.spec.ts`, after `await expect(battle).toContainText('Victory!')`:
  - `await expect(battle).toContainText(/\d+ of \d+ right/)`;
  - `await expect(battle.getByText('Next for you')).toBeVisible()`;
  - click **Focus on this**, then `await expect(battle.getByText(/^Focus: /)).toBeVisible()`.
  The world test then continues as before. The compact card keeps its title.

- [ ] **Step 2: Run the unit test to see it fail**

Run: `npx vitest run src/features/battle/summary.test.ts`
Expected: FAIL.

- [ ] **Step 3: Migration, push, summary, panel and lesson line**
- Push: `npx supabase db push --remote --yes`.
- In `BattlePanel`:
  - when the battle opens, read `topic_mastery` rows with `queryClient.fetchQuery` on `['mastery-levels', uid]` as `before` (`null` on error);
  - collect an `Answered` for each result;
  - when it finishes, refetch into `after` (`null` on error);
  - render `<BattleSummary …/>` inside the existing `finished` block, after the rewards;
  - fleeing shows no summary.
- In `LessonPlayer`: count steps right on their first check, and show `academy.firstTry` and the suggestion line on `Done`.

- [ ] **Step 4: Run the tests**

Run:
- `npx vitest run src/features/battle/ src/features/academy/`
- `npx vitest run --config vitest.rls.config.ts tests/rls/battles.test.ts`
- `npx playwright test tests/e2e/world.spec.ts tests/e2e/academy.spec.ts tests/e2e/phone-fit.spec.ts --project=online`

Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/*_answer_topic.sql src/features/battle/ src/features/academy/ src/i18n/locales/ tests/rls/battles.test.ts tests/e2e/world.spec.ts
git commit -m "feat(learning): learning summary after battles and lessons"
```

### Task 5: Duel answers count as practice

**Files:**
- Create: `supabase/migrations/<ts>_duel_practice.sql`
- Test: extend `tests/rls/duels.test.ts`

**Interfaces:**
- Server:
  - table `duel_practice(user_id uuid → auth.users on delete cascade, question_id text, day date, primary key (user_id, question_id, day))`, RLS on, no policies, revoked from `anon, authenticated`;
  - `answer_duel(p_duel, p_round, p_answer)` is re-created from `20261130150000_duels.sql`. After the answer is marked, it inserts `(uid, question_id, local_today(uid)) on conflict do nothing`, and calls `record_mastery(uid, q.subject_id, q.topic, v_correct)` only when a row was inserted;
  - `tidy_duel_practice()` (revoked from all) deletes rows older than 2 days, scheduled with `cron.schedule('tidy-duel-practice', '25 19 * * *', 'select public.tidy_duel_practice()')`.

- [ ] **Step 1: Write the failing tests** in `duels.test.ts`, reusing its setup:
- `a duel answer counts as practice once per question per day`:
  - b's total `topic_mastery.attempts` (all topics) before and after the file's duels;
  - the increase equals the number of **distinct** question ids b answered in them (all on one day).

  This is exact whether or not a question repeats; a repeat proves the once-a-day rule.
- `duel practice pays nothing`: `player_xp.xp`, `player_wallets.gold` and `arena_rating` are unchanged by answering (compare before and after a round, before the duel ends).
- `an unanswered round adds no practice`: in a round a wins before b answers, b's total attempts don't change.

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run --config vitest.rls.config.ts tests/rls/duels.test.ts`
Expected: FAIL on the practice test.

- [ ] **Step 3: Write the migration and push it**

- [ ] **Step 4: Run the tests and the security check**

Run:
- `tests/rls/duels.test.ts`
- `tests/rls/mastery.test.ts`
- `tests/rls/returning.test.ts`
- `security-ok.sql`

Expected: pass; `problems: 0`; `select jobname, active from cron.job` lists `tidy-duel-practice` as active.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/*_duel_practice.sql tests/rls/duels.test.ts
git commit -m "feat(learning): duel answers count as practice, once per question per day, with no rewards"
```

### Task 6: The Knowledge Tree and the topic sheet

**Files:**
- Create: `src/features/learning/TopicSheet.tsx`
- Modify: `src/features/learning/LearningView.tsx`. Its tree:
  - shows "After …" under a path's name;
  - marks the suggested topic **Next**;
  - every node is a button opening the sheet. The dimmed look for not-yet-opened topics stays, but they can be opened, and the Lock icon goes.
- Modify: `LearningPage.tsx` (pass `topics`, `quests` and `suggestion` down); the 7 locale files
- Test: `src/features/learning/TopicSheet.test.tsx`; extend `LearningView.test.tsx` and `tests/e2e/phone-fit.spec.ts`

**Interfaces:**
- Consumes:
  - `Path.after`, `nextActivity` (Task 1);
  - `useNextActivity`, `setFocus`, `AvailableTopic` (Tasks 1 and 3);
  - `StudentQuest` and the `['my-classes', uid]` query (`MyClassesCard.tsx`).
- Produces: `TopicSheet({ subject, topic, row, available, quests, isNext, onClose }: { subject: string; topic: string; row?: TopicRow; available?: AvailableTopic; quests: StudentQuest[]; isNext: boolean; onClose: () => void })`. It's a `Modal` showing:
  - the level and "x of y right";
  - the due date;
  - "Returning monsters bring it back on {{island}}" when due;
  - up to 3 objectives;
  - quests on this subject and topic;
  - **Focus on this** (`setFocus(subject, topic, 'chosen')`), only when `available` is set;
  - otherwise "Not at your level yet".

**English copy:**

| Key | Text |
|---|---|
| `learning.after` | After {{paths}} |
| `learning.nextMarker` | Next |
| `learning.sheet.right` | {{right}} of {{tried}} right |
| `learning.sheet.due` | Due for revision on {{date}} |
| `learning.sheet.returning` | Returning monsters bring it back on {{island}} |
| `learning.sheet.objectives` | What you'll learn |
| `learning.sheet.quests` | Class quests |
| `learning.sheet.notAtLevel` | Not at your level yet |

- [ ] **Step 1: Write the failing tests**
- `TopicSheet.test.tsx`:
  - `shows level, objectives and quests for the topic`;
  - `Focus on this sets a chosen focus`;
  - `a topic not open at the player's level says so and has no button`.
- `LearningView.test.tsx`:
  - `paths show what they come after, and the suggested topic is marked Next`;
  - `every topic opens its sheet, including one not reached yet`.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/features/learning/`
Expected: FAIL on the new tests.

- [ ] **Step 3: Build the sheet and the tree changes**

- [ ] **Step 4: Run the tests and the phone sizes**

- In `phone-fit.spec.ts`, after the skill-tree `expectFits`: open the first topic's sheet, `expectFits(page, `${tag} topic sheet`, { root: '[role=dialog]' })`, then close it.
- Run: `npx vitest run src/features/learning/` and `npx playwright test tests/e2e/phone-fit.spec.ts tests/e2e/a11y.spec.ts --project=online`

Expected: pass.

- [ ] **Step 5: Commit**

```bash
git add src/features/learning/ src/i18n/locales/ tests/e2e/phone-fit.spec.ts
git commit -m "feat(learning): Knowledge Tree links, Next marker and the topic sheet"
```

### Task 7: Mastery levels in the parent report, and telling the child

**Files:**
- Create: `supabase/migrations/<ts>_child_report_mastery.sql`
- Create: `src/features/learning/SubjectLevels.tsx`
- Modify: `src/features/parents/ParentPage.tsx` (`Report` gains `mastery?: TopicRow[]; available?: AvailableTopic[]`; the child card shows `SubjectLevels` and "Next for {{name}}: {{topic}}"), `src/features/learning/LearningPage.tsx` (the notice); the 7 locale files
- Test: `src/features/learning/SubjectLevels.test.tsx`; extend `src/features/parents/ParentPage.test.tsx`, `tests/rls/parents.test.ts`

**Interfaces:**
- Consumes: `masteryLevel`, `LEVELS`, `nextActivity`; `topics_for` (Task 2); `useGuardian` (`status === 'approved'`).
- Produces:
  - `SubjectLevels({ rows }: { rows: TopicRow[] })`: per subject, the count of topics at each of the six levels; levels with 0 are left out. It's a list with text labels (`learning.level.*`), so colour is never the only signal;
  - server: `child_report(p_child)` is re-created from `20261118110000_curriculum_tags.sql`, adding:
    - `'mastery'`: the child's `topic_mastery` rows, with the 8 columns of `TopicRow`;
    - `'available'`: `topics_for(p_child)`.
    Nothing else changes.

**English copy:**

| Key | Text |
|---|---|
| `parents.levels` | Mastery by subject |
| `parents.next` | Next for {{name}}: {{topic}} |
| `learning.parentCanSee` | Your parent can see your levels and what's next. |

- [ ] **Step 1: Write the failing tests**
- `SubjectLevels.test.tsx`: `counts topics at each level per subject`.
- `ParentPage.test.tsx`: `a child's card shows mastery by subject and what's next`, using a stand-in report with `mastery` and `available`.
- `parents.test.ts`:
  - `the report includes the child's mastery rows and open topics, for the approved parent only`;
  - the existing refusal for a stranger still holds.
- `LearningView.test.tsx` (or `LearningPage`): `a child with an approved parent is told the parent can see this`.

- [ ] **Step 2: Run them to see them fail**

- [ ] **Step 3: Migration, push, and the UI**

- [ ] **Step 4: Run the tests**

Run:
- `npx vitest run src/features/learning/ src/features/parents/`
- `npx vitest run --config vitest.rls.config.ts tests/rls/parents.test.ts`
- `npx playwright test tests/e2e/parents.spec.ts --project=online`

Expected: pass.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/*_child_report_mastery.sql src/features/learning/ src/features/parents/ src/i18n/locales/ tests/rls/parents.test.ts
git commit -m "feat(parents): mastery levels and the child's next step in the parent report"
```

### Task 8: The teacher mastery grid and CSV

**Files:**
- Create: `supabase/migrations/<ts>_class_report_mastery.sql`
- Create: `src/features/teacher/MasteryGrid.tsx`, `src/features/teacher/masteryCsv.ts`, `src/features/teacher/MasteryLab.tsx` (dev only)
- Modify:
  - `src/features/teacher/TeacherPage.tsx`: `ClassReport.students[]` gains `mastery: TopicRow[]`, plus a Students / Mastery toggle and **Download CSV**;
  - `src/app/App.tsx`: the `/dev/mastery` route inside the existing `import.meta.env.DEV` block;
  - the 7 locale files.
- Test: `src/features/teacher/masteryCsv.test.ts`, `src/features/teacher/MasteryGrid.test.tsx`; extend `tests/rls/classes.test.ts`, `tests/e2e/phone-fit.spec.ts`, `tests/e2e/a11y.spec.ts`

**Interfaces:**
- Consumes: `masteryLevel`, `SKILL_TREE` (column order), `SubjectLevels` (Task 7, shown in the lab too).
- Produces:
  - `type GridStudent = { name: string | null; questions: number; correct: number; mastery: TopicRow[] }`;
  - `gridTopics(students: GridStudent[], subject: string): string[]`: the topics at least one student tried, in `SKILL_TREE` order, then by name;
  - `masteryCsv(students: GridStudent[], subject: string, levelName: (l: Level) => string): string`:
    - header: `Student`, then each topic, then `Questions this week`, `Right this week`;
    - rows end in `\r\n`;
    - a field containing `,`, `"` or a newline is quoted, with `"` doubled;
    - a field starting with `=`, `+`, `-` or `@` is prefixed with `'`;
    - a `null` name is written `(no name)`;
  - `MasteryGrid({ students, subject }: { students: GridStudent[]; subject: string })`:
    - a table, with a cell per student × topic: the level word and colour, plus `aria-label` "{{name}}, {{topic}}: {{level}}";
    - columns page with `Paged` on a sideways phone (4 topics a page);
    - empty state `teacher.noMastery`;
  - the file name is `<class name>-<yyyy-mm-dd>.csv`, downloaded via a `Blob` and `URL.createObjectURL`;
  - server: `class_report(p_class)` is re-created from `20261118120000_teacher_mode.sql`, adding to each student `'mastery'`: their `topic_mastery` rows, with the 8 columns. `own_class` is unchanged.

**English copy:**

| Key | Text |
|---|---|
| `teacher.mastery` | Mastery |
| `teacher.csv` | Download CSV |
| `teacher.noMastery` | No mastery yet: students need to answer questions first |
| `teacher.subject` | Subject |

- [ ] **Step 1: Write the failing tests**
- `masteryCsv.test.ts`:
  - `writes a header and one line per student with level names`;
  - `quotes commas and quotes`: name `Ali, "Jr"` → `"Ali, ""Jr"""`;
  - `defuses spreadsheet formulas`: name `=HYPERLINK("x")` → starts with `'=`;
  - `a student with no name is written (no name)`.
- `MasteryGrid.test.tsx`:
  - `shows a level word in each cell, labelled for screen readers`;
  - `the empty state when no student has tried the subject`.
- `classes.test.ts`: `the class report includes each student's mastery rows; a non-teacher is refused` (the existing refusal).

- [ ] **Step 2: Run them to see them fail**

- [ ] **Step 3: Migration, push, the grid, CSV, toggle and lab**

`MasteryLab` renders `SubjectLevels` and `MasteryGrid` with stand-in rows for 6 students and 8 topics in a full-height `main`.

- [ ] **Step 4: Run the tests and the phone sizes**

- `phone-fit.spec.ts`: a test over `SIZES` that visits `/dev/mastery` and calls `expectFits`.
- `a11y.spec.ts`: add `/dev/mastery` to the signed-out paths.
- Run:
  - `npx vitest run src/features/teacher/`
  - `npx vitest run --config vitest.rls.config.ts tests/rls/classes.test.ts`
  - `npx playwright test tests/e2e/phone-fit.spec.ts tests/e2e/a11y.spec.ts --project=online`

Expected: pass.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/*_class_report_mastery.sql src/features/teacher/ src/app/App.tsx src/i18n/locales/ tests/rls/classes.test.ts tests/e2e/
git commit -m "feat(teacher): class mastery grid and CSV download"
```

### Task 9: Measuring the suggestion in /admin

**Files:**
- Create: `supabase/migrations/<ts>_admin_stats_focus.sql`
- Modify: `src/features/admin/PlayerNumbers.tsx` (two columns: "Followed a suggestion", "Back to a weak topic"), `src/features/admin/PlayerNumbers.test.tsx`
- Test: extend `tests/rls/stats.test.ts`

**Interfaces:**
- Server: `admin_stats(p_days)` is re-created from `20261205110000_admin_stats.sql`. Each day gains:
  - `followed`: distinct real players with a `learning_focus` row set that day;
  - `returned_weak`: distinct real players with a `weakest` focus set that day who answered that subject and topic in `question_attempts` between 1 and 7 days after `set_at`.

  Real players are counted the same way as now; nothing else changes.

- [ ] **Step 1: Write the failing tests**
- `stats.test.ts`: `counts a real player who followed a suggestion`. The existing unmarked guest calls `set_focus` on a topic from `my_topics`; today's `followed` is then ≥ 1. The guest marks itself `test: true` in `finally`, as the existing test does.
- `PlayerNumbers.test.tsx`: `shows followed and back-to-weak columns`.

- [ ] **Step 2: Run them to see them fail**

- [ ] **Step 3: Migration, push and the two columns**

- [ ] **Step 4: Run the tests**

Run: `npx vitest run src/features/admin/` and `npx vitest run --config vitest.rls.config.ts tests/rls/stats.test.ts`
Expected: pass.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/*_admin_stats_focus.sql src/features/admin/ tests/rls/stats.test.ts
git commit -m "feat(admin): count players who follow a suggestion and come back to a weak topic"
```

### Task 10: The learning system document, decisions, and the full check

**Files:**
- Create: `docs/LEARNING_SYSTEM.md`, written for the owner, teachers and parents. It covers:
  - the six levels with their exact criteria from `masteryLevel`;
  - the memory timer;
  - the difficulty target (decision #33);
  - the suggestion's four rules and the `chosen` focus;
  - the focus boost and its limits;
  - duel practice limits;
  - what parents and teachers see.
- Modify:
  - `docs/decisions.md`: #89 rules stay in the app; #90 the focus boost; #91 duel practice;
  - `docs/TRACKER.md`: a new session entry;
  - `docs/CHANGELOG.md`: a Phase 2 section;
  - `docs/IMPROVEMENT_ROADMAP.md`: Phase 2 statuses;
  - `docs/TESTING_REPORT.md`: a Phase 2 section;
  - `docs/TECHNICAL_ARCHITECTURE.md`: the new functions and tables;
  - `CLAUDE.md`: one line pointing to `LEARNING_SYSTEM.md`.

- [ ] **Step 1: Write the documents**

- [ ] **Step 2: Run the full check**

Run:
- `npm test`
- `npm run build`
- `npm run build:pages` then `npm run check:pages`
- `npx playwright test --project=offline --project=site`
- every `tests/rls` file and every online browser spec, one file at a time (the batch runner pattern from Phase 1);
- `security-ok.sql`.

Expected:
- unit all passed;
- build OK;
- `pages ok`;
- every file passed;
- `problems: 0`.

Anything that fails is fixed (failing test first) before Step 3.

- [ ] **Step 3: Commit**

```bash
git add docs/ CLAUDE.md
git commit -m "docs: learning system, decisions #89-91, Phase 2 tracker, changelog and testing report"
```
