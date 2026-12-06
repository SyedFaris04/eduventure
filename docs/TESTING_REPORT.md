# Testing reports

Written for the owner. Newest phase first. Nothing is listed as passing unless it ran.

## Phase 2: educational intelligence (6 December 2026)

Every result below was run on 5–6 Dec 2026 on branch `phase2-learning`, against the live Supabase project, after the
review fixes.

### Summary

| Check | Result |
|---|---|
| Unit tests (`npm test`) | **742 passed**, 1 skipped, 153 files |
| Type check and build (`npm run build`) | **OK** |
| Published site (`npm run build:pages`, `npm run check:pages`) | **`pages ok`** |
| Server tests (`tests/rls`, live project) | **37 of 37 files, 217 tests passed** |
| Browser tests, online (16 files) | **16 of 16 files, 40 tests passed** |
| Browser tests, offline and website | **6 passed** |
| Security check (`tests/sql/security-ok.sql`) | **`problems: 0`** |
| Question-picking cost with a long focus history (`tests/sql/focus-ok.sql`, new) | **`ok=t`**, slowdown 0.98 |
| Duel practice clean-up job (`tidy-duel-practice`) | Scheduled and active |

Not run, as in Phase 1: `multiplayer.spec.ts` (needs the room server running locally; this phase didn't change
multiplayer), the room server's `smoke.mjs`, and the screenshot tools.

The run was done one file at a time, as in Phase 1. `pet` (server) failed once and passed on the retry 20 minutes
later; the first failure's output wasn't kept. Two Claude sessions ended during the run, so it was resumed twice;
files that had passed were not run again.

### Server tests (`tests/rls`)

| File | Passed | File | Passed | File | Passed |
|---|---|---|---|---|---|
| academy | 8 | harvest | 9 | rls | 11 |
| achievements | 3 | island | 8 | shop | 6 |
| **battles** (extended) | 12 | islands | 8 | slash | 4 |
| board | 11 | language | 7 | **stats** (extended) | 3 |
| boss | 4 | marking | 5 | story | 6 |
| **classes** (extended) | 4 | mastery | 3 | streaks | 4 |
| curriculum | 2 | missions | 6 | teach | 4 |
| difficulty | 4 | multiplayer | 8 | treasure | 2 |
| **duels** (extended) | 7 | **parents** (extended) | 4 | trophies | 3 |
| feedback | 4 | pet | 4 | unlocks | 8 |
| festivals | 9 | production | 4 | visits | 5 |
| **focus** (new) | 9 | returning | 3 |  |  |
| friends | 6 | review | 9 |  |  |

- **focus** (new): the topics open to a player, the focus and its limits (the player's own day end, 5 answers, a
  subject change, the 21st change refused), the 4× boost through real battles, and that players can't call the
  internal helpers.
- **duels**: a duel answer counts as practice once per question per day; it pays no XP, gold or arena points; an
  unanswered round adds nothing.
- **battles**: an answer names its subject and topic, after answering only. **parents**, **classes**: the reports
  carry mastery rows for the approved parent or the class's teacher only. **stats**: a followed suggestion is counted.

### Browser tests (online)

| File | Passed | File | Passed |
|---|---|---|---|
| first-run | 5 | board | 1 |
| **world** (extended) | 2 | **landscape** (extended) | 6 |
| islands | 1 | island | 1 |
| academy | 5 | **phone-fit** (extended) | 7 |
| hall | 1 | story | 4 |
| pet | 1 | visits | 1 |
| parents | 1 | **a11y** (extended) | 2 |
| harvest | 1 | treasure | 1 |

- **world**: after a real battle, the end card shows "x of y right" and "Next for you", and **Focus on this** works.
- **landscape**: the battle end card with its learning summary is on screen at 740 × 360 and 640 × 300.
- **phone-fit**: the suggestion card on Home and My learning, the topic sheet, and the teacher grid (`/dev/mastery`)
  fit 740 × 360, 640 × 300 and 844 × 390. **a11y**: the teacher grid passes the accessibility check.

### Found by the whole-branch review, and fixed

Each fix has a test that failed first.
1. **Picking a question slowed as a player's focus history grew.** It looked the focus up once per candidate question,
   over every old focus row; with a year of rows, 100 picks hit the database's time limit. It now reads the focus
   once per pick, from the newest row (`tests/sql/focus-ok.sql`).
2. **"Due for revision: last practised 0 days ago".** A wrong answer makes a topic due within minutes, so this was
   the most common card. It now says "practised today" or "yesterday".
3. **An empty suggestion said "Win a battle to see what to learn next"**, even right after a win, or when the topics
   failed to load. A load error now shows no card, and a player who has practised sees "Nothing to suggest right now".
4. **Download CSV inside the Android app** most likely did nothing (the app's web view can't save the file). There
   the page now says to open it in a web browser.

## Phase 1 (5 December 2026)

Written for the owner. Every result below was run on 5 Dec 2026 on branch `phase1-readiness`, against the live
Supabase project. Nothing is listed as passing unless it ran.

### Summary

| Check | Result |
|---|---|
| Unit tests (`npm test`) | **702 passed**, 1 skipped, 145 files |
| Type check and build (`npm run build`) | **OK** |
| Published site (`npm run build:pages`, `npm run check:pages`) | **`pages ok`** |
| Server tests (`tests/rls`, live project) | **36 of 36 files, 205 tests passed** |
| Browser tests, online (16 files) | **16 of 16 files, 37 tests passed** |
| Browser tests, offline and website | **6 passed** |
| Security check (`tests/sql/security-ok.sql`) | **`problems: 0`** |
| Message clean-up job (`tidy-friend-messages`) | Scheduled and active |

Not run: `multiplayer.spec.ts` (it needs the room server running locally, and this phase didn't change multiplayer),
the room server's `smoke.mjs`, and the screenshot tools (`device-shots`, `site-shots`), which are not tests.

### How the long runs were done

The server and online browser tests make guest accounts on the live project, which allows only so many guest sign-ins
an hour. They were run one file at a time, and a file that failed was run again after a pause; a file counts as passed
only if a whole run of it passed. The owner raised the hourly limit during the run.

### Server tests (`tests/rls`)

| File | Passed | File | Passed | File | Passed |
|---|---|---|---|---|---|
| academy | 8 | harvest | 9 | review | 9 |
| achievements | 3 | island | 8 | rls | 11 |
| battles | 11 | islands | 8 | shop | 6 |
| board | 11 | language | 7 | slash | 4 |
| boss | 4 | marking | 5 | **stats** (new) | 3 |
| classes | 4 | mastery | 3 | story | 6 |
| curriculum | 2 | missions | 6 | streaks | 4 |
| difficulty | 4 | multiplayer | 8 | teach | 4 |
| duels | 5 | parents | 4 | treasure | 2 |
| feedback | 4 | pet | 4 | trophies | 3 |
| festivals | 9 | production | 4 | unlocks | 8 |
| friends | 6 | returning | 3 | visits | 5 |

`stats` is new in this phase: only admins can read the player numbers, test accounts are left out, and a real
(unmarked) guest is counted.

### Browser tests (online)

| File | Passed | File | Passed |
|---|---|---|---|
| first-run | 5 | landscape | 4 |
| world | 2 | island | 1 |
| islands | 1 | phone-fit | 6 |
| academy | 5 | story | 4 |
| hall | 1 | visits | 1 |
| pet | 1 | a11y | 2 |
| parents | 1 | treasure | 1 |
| harvest | 1 | board | 1 |

### Problems found while testing

1. **Fixed: the welcome page could crash if the 3D hero failed to download.** `academy` (its first test) and `visits`
   failed the same way: the page swapped to "Unexpected Application Error!". The 3D hero on the welcome page is
   downloaded separately, and nothing caught a failed download. It happened here on a freshly started test server, but
   a player on a patchy phone network, or with a tab left open across a release, would hit the same thing. The hero is
   now wrapped in the same guard the character creator's 3D preview already had, so a failed download leaves the
   painted backdrop and the page keeps working. A new unit test (`WelcomePage.hero.test.tsx`) failed before the fix
   and passes after it. With the fix, `academy` and `visits` passed 6 of 6, while the test server's log still showed
   the failed download.
2. **Not reproduced: `story` (server test) failed twice early in the run.** The failure began in a step that wins a
   battle. The file then passed three times: on its own, and once side by side with `battles`. It may be flaky; it
   is worth watching.
3. **Not a fault: two test runners overlapped for part of the run.** `first-run` and `world` failed in the second
   runner only with "port 5174 is already used". Both passed in the other runner.

### Fixed earlier in this phase (all re-checked above)

- The Journal's missions shrank to an unreadable size on a sideways phone (`phone-fit`).
- World Settings shrank to a third of its size on small phones with a large font (`phone-fit`, `landscape`).
- The festival chip's spoken name didn't start with the words it shows (`a11y`).
