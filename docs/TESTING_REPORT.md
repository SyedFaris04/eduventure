# Testing report: Phase 1 (5 December 2026)

Written for the owner. Every result below was run on 5 Dec 2026 on branch `phase1-readiness`, against the live
Supabase project. Nothing is listed as passing unless it ran.

## Summary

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

## How the long runs were done

The server and online browser tests make guest accounts on the live project, which allows only so many guest sign-ins
an hour. They were run one file at a time, and a file that failed was run again after a pause; a file counts as passed
only if a whole run of it passed. The owner raised the hourly limit during the run.

## Server tests (`tests/rls`)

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

## Browser tests (online)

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

## Problems found while testing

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

## Fixed earlier in this phase (all re-checked above)

- The Journal's missions shrank to an unreadable size on a sideways phone (`phone-fit`).
- World Settings shrank to a third of its size on small phones with a large font (`phone-fit`, `landscape`).
- The festival chip's spoken name didn't start with the words it shows (`a11y`).
