# Phase 2: educational intelligence — design

Date: 5 December 2026. Roadmap: [IMPROVEMENT_ROADMAP.md](../../IMPROVEMENT_ROADMAP.md), Phase 2. Feature cards L1–L4,
P1 and P2 are in [PRODUCT_AUDIT.md](../../PRODUCT_AUDIT.md), section 11.

## Intent

Players learn by battling in the world, but the game never tells them how a battle went for their learning, or what
to do next. Duels don't count as practice, and the skill trees don't show how topics connect. Parents see weak and
strong topics but not the six mastery levels, and teachers see activity but not mastery.

Phase 2 closes that loop:
- feedback after every battle and lesson;
- one clear suggestion with its reason, which leads back into the world;
- duels count as practice;
- the same picture for parents and teachers.

The aim (from the Phase 0 research) is for players to return to weak topics and keep learning inside the game, not
in a separate quiz.

## Goals

- **L1:** a learning summary at the end of every battle and lesson.
- **L2:** one "next best activity" with its reason, on Home, on My learning and in the battle summary. Taking it sends
  the player into the world, with that topic coming up more often.
- **L3:** duel answers update topic mastery and the memory timer, once per question per player per day, with no
  rewards.
- **L4:** Knowledge Tree: prerequisite links between paths, plus a topic sheet showing the topic's objectives, level,
  revision timer, quests and a "Focus on this" button.
- **P1:** the parent report shows the six mastery levels per subject, and the child's suggestion.
- **P2:** a topic-by-student mastery grid for each class, and a CSV download.
- `docs/LEARNING_SYSTEM.md`: the rules, in plain words.
- The suggestion's effect is measured in `/admin`.

## Non-goals

- Lessons (Code Academy, Language Hall) still don't change topic mastery.
- No practice round outside the world (option B, declined).
- No new question content, and no new islands.
- Duel answers give no XP, gold, arena-rating change, missions, streak days or pet growth.

## Anti-goals (failures even if it works)

- **The tree locks content.** It only suggests; every topic at the player's level can be opened and focused.
- **The summary slows play.** It sits inside the existing victory/defeat card: no extra screen, no extra tap.
- **The suggestion ignores the player's level.** It only offers topics with published questions at that level.
- **Duels become a mastery farm.**
- **Parents or teachers see more than learning data.**

## Constraints

- The standing rules in `CLAUDE.md`:
  - rewards only through `security definer` functions;
  - every DB change is a migration;
  - no fake data (empty states instead);
  - rules enforced on the server;
  - every button works.
- Every new string exists in all 7 locales (a parity test checks).
- Every new or changed screen:
  - fits 740 × 360, 640 × 300 and 844 × 390 without page scrolling (pages, not scroll; `Paged`, `FitToScreen`);
  - passes the axe check.
- Server tests for every new function and every changed function; `tests/sql/security-ok.sql` stays at `problems: 0`.
- Test sign-ins pass `test: true` (decision #84).

## Approaches considered

**Where the suggestion leads (owner chose A).**
- **A. Into the world (chosen):** "Go there" sets a focus topic and takes the player to that subject's island. The
  focus topic comes up 4× as often in battles (the teacher-quest boost already works this way). Learning stays
  inside the game, but the topic is likely rather than certain.
- **B. A practice round:** five questions on the topic, straight from the card. Fast and exact, but it skips the
  world. Declined.

**Where the rules run (owner chose 1).**
- **1. In the app (chosen):**
  - the levels (`masteryLevel`), the topic order (`SKILL_TREE`) and the new suggestion function are TypeScript, in
    one place;
  - the server does only what must be trusted: the duel limits, checking and storing the focus, and giving parents
    and teachers the rows they're allowed to see.
- **2. On the server:** SQL copies of the levels, the tree and the suggestion, kept in step by a test. Declined: two
  copies of every rule, for no visible gain now. (If an email report ever needs them, port them then.)

## Design

### Shared: the topics a player can be offered (server)

`my_topics()` returns the player's available topics: one row per (subject, topic) that has at least one question
open to the player. That uses the same filter `pick_question` uses: the player's level in `q.level_ids`, their
subjects, and `question_open_to`. Each row carries:
- `subject`, `topic`;
- `island` (`topic_island(subject)`);
- `questions` (count);
- `objectives` (up to 3 distinct `objective` texts from those questions).

An internal `topics_for(p_user)` does the work; `my_topics()` wraps it for `auth.uid()`. Players can't read
`questions` directly, which is why this is a function.

### L2. Next best activity (app)

`nextActivity({ rows, topics, tree, now })` in `src/features/learning/next.ts`, a pure function. It returns
`{ subject, topic, island, reason, detail }` or `null`. Only topics in `topics` (available at the player's level)
are considered.

The first rule that matches wins:
1. **`due`:** the most overdue topic (`attempts > 0`, `due_at <= now`). Detail: days since last seen.
2. **`weakest`:** the lowest `mastery` among topics at level `learning`. Detail: right / tried.
3. **`next`:** walking the player's subjects' paths in `SKILL_TREE` order, the first topic that is `not_started` or
   `exploring` and whose previous topic is `improving` or better. A path's first topic counts when the paths it
   comes after are started (see L4). Detail: the path name and the topic before.
4. **`new`:** the first available topic in the player's subjects that has never been tried.

If nothing matches, the card shows an empty state ("Win a battle to see what to learn next"). It is never invented.

**Focus (server).**
- Table `learning_focus`: `id`, `user_id`, `subject_id`, `topic`, `reason`, `set_at`, `expires_at`. Rows are kept,
  so they can be counted.
- `set_focus(p_subject, p_topic, p_reason)`:
  - checks the topic is in `topics_for(auth.uid())` and the reason is one of the four;
  - inserts a row that expires at the end of the player's local day;
  - limited to 20 calls a day per player.
- `pick_question` multiplies the weight of the current focus topic by 4. The current focus is the newest row not yet
  expired, and only while the player has answered fewer than 5 questions on that topic since `set_at`. When a teacher
  quest also boosts the topic, the larger boost applies, not the product (`greatest(quest_boost, focus_boost)`).
- The focus only changes which questions are picked: no rewards, no locks.

**Where the suggestion appears.**
- **Home** (`HomePage`, and `HomeLobby` on a sideways phone): a card with the topic, the reason in words, and
  **Go there**. That calls `set_focus`, sets the place to the topic's island (`setPlace`) and enters the world.
- **My learning:** the same card at the top.
- **The battle summary:** one line with the suggestion and **Focus on this**, which calls `set_focus` without
  travelling. The line names the island when it differs; the player travels by the jetty as usual.
- While a focus is active, the card on Home and My learning says so ("Focus: Fractions, on Mathematics Mountains").

### L1. Learning summary

**After a battle,** inside the existing victory/defeat card in `BattlePanel`:
- "x of y right" for this battle;
- up to 3 topics practised: the topic name, its level badge, and "↑ Improving" when the level went up;
- for a wrong answer, one "Revise: <topic>" line (the per-answer "Why not?" stays as it is);
- the L2 suggestion line.

The level change compares `masteryLevel` on the `topic_mastery` rows cached when the battle started with the rows
refetched when it ends. `answer_question` adds `subject` and `topic` to its result (after answering, so nothing new
is revealed before an answer). Fleeing shows no summary.

**After a lesson,** on the existing `Done` screen in `LessonPlayer`:
- "x of y steps right first time";
- the L2 suggestion line.

Lessons don't change mastery, so there are no level lines.

### L3. Duel answers count as practice (server)

- Table `duel_practice (user_id, question_id, day)`, primary key on all three, where `day` is the player's local day.
- In `answer_duel`, after the answer is marked: insert a row; only if it was new, call `record_mastery(uid, subject,
  topic, correct)`. That's the same mastery and memory-timer update a battle answer makes.
- Only a player who answers reaches this code, so unanswered rounds never count.
- No change to XP, gold, arena rating, missions, streaks or the pet. `after_answer` is **not** called.
- `duel_practice` is cleared of rows older than 2 days by the existing daily cron, as a second job.

### L4. Knowledge Tree

- `Path` in `skillTree.ts` gains an optional `after: string[]`: the ids of paths in the same subject that come
  first. For example, mathematics `fractions` and `algebra` come after `number`, and `calculus` after `algebra`. The
  builder sets the links from usual school order; a unit test checks every id exists in that subject and there are
  no cycles.
- My learning's tree shows each path's prerequisite ("after Number") and marks the L2 topic as **Next**.
- Every topic can be opened as a sheet (a modal that fits the phone sizes) showing:
  - the level and "x of y right";
  - when it's due for revision ("Returning monsters bring it back on <island>" when due);
  - up to 3 objectives from `my_topics`;
  - the player's open teacher quests on that topic;
  - **Focus on this** (L2's action).
- A topic that isn't available at the player's level shows "Not at your level yet" and no button. It is never
  locked otherwise.

### P1. Parent report

- `child_report` adds:
  - `mastery`: the child's `topic_mastery` rows (subject, topic, attempts, correct, mastery, strength_days, due_at,
    last_seen);
  - `topics`: `topics_for(child)`;
  - `subjects`: the child's academic profile subjects.
- The parent page shows, per subject, the count of topics at each of the six levels, and "Next for <name>: <topic>
  (<reason>)". It is computed with the same `masteryLevel` and `nextActivity`, with no button.
- **The child is told:** My learning shows "Your parent can see your levels and what's next" when the player has an
  approved parent link (ICO standard 11).

### P2. Teacher mastery grid and CSV

- `class_report` adds `mastery` per student: their `topic_mastery` rows.
- Consent: joining a class already requires a parent's approval for under-13s (`join_class`), and `own_class`
  limits the report to the class's teacher. No new consent step.
- The teacher page gets a **Mastery** view:
  - a subject picker;
  - rows are students, columns are that subject's topics that at least one student has tried;
  - each cell shows the level as a short word and a colour, so colour is never the only signal, and is labelled for
    screen readers;
  - on a sideways phone, the columns page with `Paged`.
- **Download CSV** is built in the browser (a `Blob`). Columns: student name, then one per topic (the level name),
  then the week's questions and right answers. The file is named `<class name>-<yyyy-mm-dd>.csv`. Only the names
  already shown to the teacher are included.

### Measuring it (admin)

`admin_stats` adds per day:
- `followed`: real players who set a focus;
- `returned_weak`: players with a `weakest` focus who answered that topic again 1–7 days after setting it.

`/admin` shows both. Test accounts are left out, as now.

### LEARNING_SYSTEM.md

Written for the owner, teachers and parents:
- the six levels and their criteria;
- the memory timer;
- the difficulty target;
- the suggestion's order;
- the focus boost and its limits;
- duel practice limits;
- what parents and teachers can see.

## Done when

- Server tests prove:
  - a duel answer moves mastery once per question per day, never for an unanswered round, and leaves XP, gold and the
    arena rating unchanged;
  - `set_focus` refuses topics outside the player's level or subjects, and a 21st call in a day;
  - the focus boost ends after 5 answers or at day end;
  - `child_report` and `class_report` refuse anyone but the parent or teacher, as now;
  - `admin_stats` counts follows.
- Unit tests:
  - `nextActivity`, for each rule and the empty state;
  - the prerequisite links (exist, no cycles);
  - the summary's level-change lines;
  - the CSV's contents.
- A browser test: after a real battle, the summary and the suggestion show, and **Focus on this** works.
- `phone-fit` and `landscape` cover every new panel at 740 × 360, 640 × 300 and 844 × 390; `a11y` covers My learning
  and the teacher grid.
- Decisions recorded:
  - #89: rules stay in the app;
  - #90: the focus boost;
  - #91: duel practice.

## Calls I made (the owner can overrule)

- The summary sits inside the existing end card, not on its own screen.
- In the world, the suggestion sets a focus without travelling; Home and My learning travel too.
- The focus lasts until the end of the player's day or 5 answers on the topic. The boost is 4×, the same as teacher
  quests; when both apply, the larger counts, not the product.
- Duel practice skips missions, streaks and the pet, not only rewards.
- The CSV lists level names, not raw percentages.
- `answer_question` returns the topic after answering, instead of showing it on the question.

## Left to the builder

- The exact prerequisite links per subject.
- The card and sheet layouts within the phone sizes.
- The wording of reasons in the 7 locales.
- The order of slices, as long as each slice runs before the next starts.
