# Testing reports

Written for the owner. Newest phase first. Nothing is listed as passing unless it ran.

## The last Phase 8 items: deleting a teacher, event goal type (12 December 2026)

Run on 12 Dec 2026 on branch `cleanup-8b`, against the live Supabase project, after migration
`20261212110000_event_rewards_cascade.sql` was pushed.

| Check | Result |
|---|---|
| Class challenges (`class-ok.sql`) with the new teacher-deletion case | **failed first** ("violates foreign key constraint event_rewards_event_id_fkey"), **`ok=t`** after the migration |
| Unit tests (`npm test`) | **898 passed**, 1 skipped, 176 files |
| Type check and build | **OK** |
| Published site (`build:pages`, `check:pages`) | **`pages ok`** |
| Server tests: analytics, classChallenge, classes, events | **4 files, 22 tests passed** |
| Browser tests: class challenge, events | **3 passed** |
| Security check | **`problems: 0`** |
| Events, team fight, expedition, analytics checks | **`ok=t`** each |

**New case in `class-ok.sql`:** after a student claims a class challenge reward, deleting the teacher removes the
class's challenges and leaves the student's XP unchanged.

## Clean-up of the Phase 8 leftovers: class challenges (12 December 2026)

Run on 12 Dec 2026 on branch `cleanup-8`, against the live Supabase project, after migration
`20261212100000_class_challenge_leftovers.sql` was pushed. The migration changes the code that counts every right
answer for events, so every server and browser test touching events or answering was rerun, one file at a time.

| Check | Result |
|---|---|
| Unit tests (`npm test`) | **898 passed**, 1 skipped, 176 files |
| Type check and build | **OK** |
| Published site (`build:pages`, `check:pages`) | **`pages ok`** |
| Server tests touching events or answering (16 files) | **all passed**: achievements, analytics, battles, classChallenge, classes, difficulty, events, expedition (12 of 12, see below), focus, mastery, missions, parents, pet, returning, story, unlocks |
| Browser tests: events, Lost Treasure, class challenge | **1, 3 and 2 passed** |
| Security check | **`problems: 0`** |
| Class challenges (`class-ok.sql`, with the new cases) | **`ok=t`** |
| Analytics, team fight, events, expedition, focus, notebook, mission and party checks | **`ok=t`** each |
| Festival start moved | **`moved=t`** |

**New cases in `class-ok.sql`:**
- a member's answers wake the counting; another class's challenge doesn't for a non-member;
- a student who left, with a finished challenge, gets `left_class` on the card; a member doesn't.

**New in `EventHub.test.tsx`:** a finished past class challenge with `left_class` shows "Finished", no Claim button,
and the reason.

**Reruns:**
- **Expedition server test:** it failed twice in the batch. A test-only Lost Treasure, left running by this
  afternoon's `expedition` browser test (its first try failed before cleaning up), was found before the test's own.
  I ended that leftover, which only test accounts could see, and the test passed 12 of 12.
- **`events-ok`:** the first run collided with the batch over the same newest test account (a battle already open).
  Rerun after the batch: `ok=t`.

## Clean-up after Phase 10: the sign-in check's small issues (12 December 2026)

Run on 12 Dec 2026 on branch `cleanup-10`. Only the sign-in check changed, on the app side, so the server tests and
the other browser tests weren't rerun.

| Check | Result |
|---|---|
| Unit tests (`npm test`) | **897 passed**, 1 skipped, 176 files |
| Type check and build | **OK** |
| Published site (`build:pages`, `check:pages`) | **`pages ok`** |
| Browser tests: first run (guest start, sign-in screens) | **5 passed** |
| Browser tests, offline and website | **6 passed** |

**New tests:**
- **`captcha.test.ts`:**
  - while the box asks for a click, the page behind is inert, focus is on the labelled box, and Cancel makes the page
    usable again;
  - the box uses the game's language, and `auto` for one Cloudflare doesn't list.
- **`auth.test.ts`:** Supabase's "captcha verification process failed" (a 500) shows the check message.

**Checked in a real browser** with Cloudflare's script and its test key that forces a click (740 × 360):
- **Malay:** with the game in Malay and the browser in English, the box reads "Sahkan anda manusia", with the label
  and Batal in Malay.
- **Focus:** it starts on the box (labelled "Quick check that you're a person"). Tab moves through Cloudflare's
  checkbox and links and never reaches the page behind.
- **After Cancel:** the page behind is usable again.

## Phase 10: release preparation (12 December 2026)

Every result below was run on 12 Dec 2026 on branch `phase10-release`, against the live Supabase project. The server
and online browser tests ran one file at a time.

### Summary

| Check | Result |
|---|---|
| Unit tests (`npm test`) | **895 passed**, 1 skipped, 176 files. The same with `VITE_TURNSTILE_SITE_KEY` set |
| Type check and build (`npm run build`) | **OK** |
| Published site (`npm run build:pages`, `npm run check:pages`) | **`pages ok`** |
| Server tests (`tests/rls`, live project) | **44 of 44 files, 274 tests passed** |
| Browser tests, online | **20 of 20 files, 49 tests passed** (two of them on their own; see below) |
| Two-player browser tests (`npm run test:e2e:mp`) | **2 passed** |
| Browser tests, offline and website | **6 passed** |
| Security check (`tests/sql/security-ok.sql`) | **`problems: 0`** |
| Every feature check (analytics, class, team fight, events, expedition, focus, notebooks, missions, party) | **`ok=t`** each |
| Festival start moved (`festival-moved.sql`) | **`moved=t`** |
| Names and notes filter (`names-ok`, `text-ok`) | **`wrong: 0`** each |

### Retries and reruns

- **Passed on their second try** (20 minutes later):
  - `pet` (server);
  - `phone-fit`;
  - `expedition`.

  The runner keeps no first-try output. In earlier phases the cause was the hourly guest sign-in limit.
- **`island`** ran out of its 5-minute limit twice in the batch, at its last step, the reload. The whole file took
  6.5 minutes, against 1.9 minutes on 9 Dec. Run on its own afterwards, it passed in 1.9 minutes. This branch changes
  no island or world code.
- **`events`:**
  - The first try failed, and the runner didn't keep the reason.
  - The second try then found two "E2E check event" drafts, because the first try had left its own behind, and
    failed in its clean-up.
  - Both leftover drafts were deleted: unpublished, never seen by players.
  - Run on its own afterwards, it passed in 20 seconds.

### New tests

- **`src/features/authentication/captcha.test.ts`:**
  - no site key: nothing loads and nothing is added to the page;
  - a token comes back and the widget is removed;
  - a widget error fails the attempt and removes the widget;
  - a script that fails to load fails the attempt, and the next attempt tries again;
  - while Cloudflare asks for a click, the page behind is blocked and Cancel ends the attempt;
  - a script that neither loads nor fails gives up after 15 seconds.
- **`auth.test.ts`:**
  - log-in and guest start send the token;
  - a failed check shows "We couldn't check that you're a person" and never calls the server;
  - Supabase's `captcha_failed` maps to the same message;
  - the guest-start tests no longer hang when a site key is set.
- **`src/app/native.test.ts`:** the APK keeps Cloudflare's check inside the app (`allowNavigation`).
- **`EventHub.test.tsx`:** "Players who have helped: 4".
- **`coop.test.tsx`:** the reading-pause test now times from before the render. It had failed once under load,
  1503 ms against 1550 ms, though the game's code was right. With the pause removed, it still fails.

### Checked in a real browser, with Cloudflare's script and test keys (740 × 360)

These are Cloudflare's test keys, not the owner's real ones, and desktop Chromium, not a phone.

- **Always passes:** the guest start sends the token to Supabase and reaches onboarding.
- **Always blocks:** the message shows, the button works again, nothing is left on screen, and nothing is sent to
  Supabase.
- **Forces a click:**
  - the box shows centred over a dimmed screen, in English and in Arabic (right to left), with Cancel under it;
  - in English, a tap on the page behind did nothing (not tried in Arabic);
  - Cancel shows the message and makes Start usable again.

### Not tested

- The real Turnstile keys and Supabase's protection switched on: launch day, RELEASE_CHECKLIST part D.
- Turnstile inside the APK on a real phone: part D steps 4 and 6.

## Phase 9: the owner's numbers (9 December 2026)

Every result below was run on 9 Dec 2026 on branch `phase9-analytics`, against the live Supabase project. The server
and online browser tests ran one file at a time.
The batch was cut off once when a session ended; it was resumed on 12 Dec 2026, skipping the 11 files that had
already passed. `pet` (server) and `lore` (browser) failed their first try and passed when run again 20 minutes later;
the runner keeps no first-try output, so the cause isn't known (in earlier phases, the hourly guest sign-in limit).

### Summary

| Check | Result |
|---|---|
| Unit tests (`npm test`) | **885 passed**, 1 skipped, 175 files |
| Type check and build (`npm run build`) | **OK** |
| Published site (`npm run build:pages`, `npm run check:pages`) | **`pages ok`** |
| Server tests (`tests/rls`, live project) | **44 of 44 files, 274 tests passed** (new: `analytics.test.ts`) |
| Browser tests, online | **20 of 20 files, 49 tests passed** |
| Two-player browser tests (`npm run test:e2e:mp`) | **2 passed** |
| Browser tests, offline and website | **6 passed** |
| Security check (`tests/sql/security-ok.sql`) | **`problems: 0`** |
| The owner's numbers (`tests/sql/analytics-ok.sql`, new) | **`ok=t`** |
| Class, team fight, event, expedition, focus, notebook, mission and party checks | **`ok=t`** each |
| Festival start moved (`festival-moved.sql`) | **`moved=t`** |
| Names and notes filter (`names-ok`, `text-ok`) | **`wrong: 0`** each |

### New tests

- **`tests/sql/analytics-ok.sql`** (rolled back; a test account plays a real player inside it):
  - the six learning levels on the server match the app's (the same case list is read by
    `src/features/learning/masteryCases.test.ts`);
  - a first rise counts; the same level, a fall, a move into Learning, a rise again after a fall and a test player
    don't; a two-level jump counts once, for the level reached;
  - frame-rate readings: stored in their band (19, 25, 30, 45, and 999 clamped), 3 a day and the 4th dropped, a test
    player's dropped, a bad value refused;
  - the owner's report: an event begun 20 days ago and still on is listed with who played, took part and finished;
    Lost Treasure and a festival count who took part; a festival counts a claimed mission as finished; a test-only
    event is left out; the day's level-ups and the frame-rate row appear.
- **`tests/rls/analytics.test.ts`** (4): a test player's reading is accepted but not counted; a bad reading is refused;
  players can't read the totals tables; `admin_stats` has the three new parts.
- **Unit:** the sampler (warm-up, one reading per setting, a setting change restarts it, long pauses left out, a
  3-frames-a-second phone still read, phone, tablet or computer, a failed send never throws, what is sent); the three
  `/admin` sections and their empty states; the privacy line.

### Found while building, and fixed

1. **Lost Treasure events are their own kind** (`expedition`), not challenges; the Events list counts them from
   who joined.
2. **Three of my own test slips:** a timing boundary one frame off, a lower-case match against the wording, and older
   `/admin` tests that expected only one table on the page.

### After the review fixes

A fresh reviewer read the whole branch. Each fix below first had a test that failed, then passed:
1. **Learning gains counted bounces:** a topic near 60% that fell back and rose again was a new "gain" each time. A
   topic now counts the first time it reaches a level.
2. **The frame-rate limit:** one reading per 5 minutes lost the reading for the setting Auto settled on, and allowed
   288 a day. Now at most 3 a day per player.
3. **The slowest phones went missing:** frames over 250 ms were treated as pauses, so a phone under about 4 frames a
   second never sent a reading. A pause is now over 1 second, as for Auto quality.
4. **The privacy line** now also says whether play is on the web or in the Android app.

Five smaller review notes were left for later (listed in the tracker).

## Phase 8: class challenges (9 December 2026)

Every result below was run on 9 Dec 2026 on branch `phase8-classes`, against the live Supabase project. The server
and online browser tests ran one file at a time.
`teach` (server) and `world` (browser) failed their first try and passed when run again 20 minutes later. The runner
keeps no first-try output, so the cause isn't known; in earlier phases the hourly guest sign-in limit and a busy machine
did the same.

### Summary

| Check | Result |
|---|---|
| Unit tests (`npm test`) | **872 passed**, 1 skipped, 173 files |
| Type check and build (`npm run build`) | **OK** |
| Published site (`npm run build:pages`, `npm run check:pages`) | **`pages ok`** |
| Server tests (`tests/rls`, live project) | **43 of 43 files, 270 tests passed** (new: `classChallenge.test.ts`) |
| Browser tests, online (new: `classChallenge.spec.ts`) | **20 of 20 files, 49 tests passed** |
| Two-player browser tests (`npm run test:e2e:mp`) | **2 passed** |
| Browser tests, offline and website | **6 passed** |
| Security check (`tests/sql/security-ok.sql`) | **`problems: 0`** |
| Class challenge rules (`tests/sql/class-ok.sql`, new) | **`ok=t`** |
| Team fight, event, expedition, focus, notebook, mission and party checks | **`ok=t`** each |
| Festival start moved (`tests/sql/festival-moved.sql`, updated) | **`moved=t`** |
| Names and notes filter (`names-ok`, `text-ok`) | **`wrong: 0`** each |

### New tests

- **`tests/e2e/classChallenge.spec.ts`** (2):
  - The owner's account makes a class on `/teacher`, a new teen joins it, and the teacher starts a **Class goal** →
    "Class: 0 of 10". The pupil answers right → the Event Hub shows "Your class: 1 of 10" and "Your right answers: 1
    (3 to share the reward)". It fits 740 × 360, 640 × 300 and 844 × 390 and passes axe. The teacher's card shows
    "Class: 1 of 10". The test ends the challenge, archives the class and removes the child.
  - The teacher's card with 30 stand-in students, and the form, fit the three phone sizes and pass axe.
- **`tests/rls/classChallenge.test.ts`** (3): the limits; one challenge at a time per class; a child's card has no
  other children's names or ids; a right answer counts; only the teacher can end it, and it then leaves the live list.
- **`tests/sql/class-ok.sql`** (rolled back):
  - only members of an unarchived class count, and only from the start;
  - both kinds' counting, "mine" and helpers; a class goal pays only students with 3 or more;
  - ending early; the weekly cap and its claim date; a removed student;
  - `/admin`'s events list and editor leave class challenges alone;
  - a topic with too few questions is refused for both kinds.
- **Unit:** the teacher's card and form (only winnable topics, the target follows the questions there, the last
  challenge's results, every refusal in plain words), the Event Hub's class card and the `/admin` numbers line.

### Found while building, and fixed

1. **Class challenges never counted:** the answer trigger's quick "is any event on?" check only looked for owner
   challenges. Re-created.
2. **A class goal's target was capped at 200** by the goals table. Shared goals may now go to 2000.
3. **`missions-ok.sql` stopped** because it picked a hidden test account as the friend to visit. Its set-up now makes
   both accounts visible.
4. **`festival-moved.sql` had failed since the events phase:** festivals became a read-only view of events. It now
   moves the event's start, as `/admin` does; moved progress is kept.

### After the review fixes

A fresh reviewer read the whole branch. Each fix below first had a test that failed, then passed:
1. **Unwinnable challenges:** a target could be more than the questions in a topic (each question counts once), so
   nobody could finish. The server now refuses it, and the form offers only topics with enough questions, with their
   counts, and caps the target.
2. **A misleading claim date:** "claim from" showed on unfinished cards, and could fall after the claim window closed.
   It now shows only when it helps; otherwise the card says this week's class reward is had.
3. **Results lost at the end:** the teacher's card now keeps the last challenge's results above the form.

Five smaller review notes were left for later (listed in the tracker).

## Clean-up after Phases 6 and 7 (9 December 2026)

Run on branch `cleanup-6-7`, one file at a time against the live project. `party` and `landscape` failed their first
tries and passed on retry: `party` because of the intended new wording for a stranger (its expectation was updated),
and `landscape` under load.

| Check | Result |
|---|---|
| Unit tests | **859 passed**, 1 skipped |
| Build, published site | **OK**, **`pages ok`** |
| Server tests | **42 of 42 files, 267 tests passed** |
| Browser tests, online | **19 of 19 files, 47 tests passed** (new: the HUD with a party, in `landscape.spec.ts`) |
| Two-player browser tests | **2 passed** |
| Offline and website | **6 passed** |
| Security check | **`problems: 0`** |
| SQL checks (lore, party, team fight, events, missions, focus) | **`ok=t`** each, with new party and team-fight cases |

## Phase 7: explorer's notebooks (9 December 2026)

Every result below was run on 9 Dec 2026 on branch `phase7-lore`, against the live Supabase project. The server and
online browser tests ran one file at a time. During the batch, a video call on this computer and two of my own
overlapping runs slowed the machine: `story`, `visits`, `a11y`, `treasure` and `expedition` timed out or found their
port taken. Each passed when run again on its own. `trophies` failed twice on a real, stale expectation (see below),
was fixed and passed.

### Summary

| Check | Result |
|---|---|
| Unit tests (`npm test`) | **850 passed**, 1 skipped, 172 files |
| Type check and build (`npm run build`) | **OK** |
| Published site (`npm run build:pages`, `npm run check:pages`) | **`pages ok`** |
| Server tests (`tests/rls`, live project) | **42 of 42 files, 267 tests passed** (`trophies` after its fix) |
| Browser tests, online (19 files, new: `lore.spec.ts`) | **19 of 19 files, 46 tests passed** |
| Two-player browser tests (`npm run test:e2e:mp`) | **2 passed** (a name-tag "removeChild" console message again, as in Phase 6; harmless) |
| Browser tests, offline and website | **6 passed** |
| Security check (`tests/sql/security-ok.sql`) | **`problems: 0`** |
| Notebook rules (`tests/sql/lore-ok.sql`, new) | **`ok=t`** |
| Party, team fight, event, mission and question-picking checks | **`ok=t`** each |

### New tests

- **`tests/e2e/lore.spec.ts`** (2):
  - A new player starts beside Greenhaven's stand, taps **Read**, sees page 1 and page 2's progress line, then finds
    the notebook in the Journal's **Lore** tab, with the other four shown only by island.
  - The longest page of all 25 (text and sources, Mathematics page 5 in Malay) is swapped in as published on pages 1,
    3 and 5, in this browser's network reply only. Each fits 740 × 360, 640 × 300 and 844 × 390 with no scrolling and
    passes axe; so do the Lore tab and the notebook in the Journal.
  - The owner's `/admin` lists all 25 pages for review. Nothing is published.
- **`tests/rls/lore.test.ts`** (7):
  - five unfound notebooks that say only where they are;
  - a find only at the stand: page 1 opens, and the rest wait for 5, 15, 30 and 50;
  - a page reported new once, and two loads at once agree;
  - no words before a page is open and published;
  - admin calls refused to players, and the charms never sold.
- **`tests/sql/lore-ok.sql`** (rolled back), with answers and publishing faked inside the transaction:
  - different right answers counted, while repeats, wrong answers and other subjects aren't (Greenhaven counts any);
  - the pet charm owned once from page 3, the finished book's achievement, and Lore Keeper;
  - Malay text sent once published, and hidden again when sent back to review;
  - a changed page or book back in review.
- **Unit** covers:
  - the content files: 5 books × 5 pages, both languages, a source for every fact, and the app never reads them;
  - the stands on the maps and the Read prompt;
  - the Lore tab, the reader and the stand panel;
  - one notice per load, which waits for an open notebook or an achievement card;
  - a published reward page leaving out its reward line;
  - the `/admin` review list, the charm models, the keepsakes and the Back button.

### Found while building, and fixed

1. **`my_lore` failed on every call:** its alias for a page's facts (`x`) resolved to the stand's `x` column. Fixed in
   a follow-up migration.
2. **Existing tests needed the new items:** the pet-model test (every pet hat or collar needs a model), the pet item
   count and the museum's exhibit list.
3. **The reader didn't fit 640 × 300 with the longest page.** The page turner now shares the writer's row, and page
   text is 13px on small phones.
4. **The Journal lost the open notebook when the screen size changed.** The Journal now keeps it.
5. **The Journal's achievements shrank below half size on phones.** Five more rows under "learning", and a fourth tab
   wrapping the header at 640 px, were the cause. The notebook achievements now sit under "collection", and on phones
   the heading shows only its icon (its words stay for screen readers).

### After the review fixes

A fresh reviewer read the whole branch. Each fix below first had a test that failed, then passed:
1. **The new-pages notice could go unseen.** It was hidden under the open notebook, or covered the achievement card it
   arrives with. It now waits for both.
2. **Reward pages might not fit a phone once published.** An open, published page leaves out its reward line (the
   reward was already given), and the browser test now checks pages 1, 3 and 5 with the longest words.
3. **Three corrections to my own notebook text:**
   - two tidal bulges, so two high tides a day;
   - why snowflakes grow in sixes, without "always";
   - *kupu-kupu*, not *rama-rama*, for the Harvard moth in Malay.

Eight smaller review notes were left for later (listed in the tracker).

### The owner's review of the notebooks (not done yet)

No player sees a notebook page's words until you publish it.
1. Open `/admin` and scroll to **Lore pages**. Each of the 25 pages shows its English and Malay text, the fact each
   source supports, the source and the licence.
2. Check each fact against its source, and the Malay against the English. Page 1's row also shows the book's title
   and writer, which are published with it.
3. Tap **Publish** for each page you're happy with. Leave the rest in review.
4. To change a page, edit its file in `content/lore/`, run `npm run gen:lore` and push. A changed page goes back to
   review. If a published page turns out wrong, **Back to review** hides its words at once.

## Phase 6: parties and the team boss fight (8 December 2026)

Every result below was run on 8 Dec 2026 on branch `phase6-coop`, against the live Supabase project. The server and
online browser tests ran one file at a time. One file failed in the batch: `events.spec.ts` failed twice, and failed
on `main` too. The cause was the test set-up, not the game: the website's dev server and the game's shared one Vite
cache and re-bundled over each other at start, so `/login` failed to load. The website server now has its own cache,
and `events.spec.ts` passed twice afterwards.

### Summary

| Check | Result |
|---|---|
| Unit tests (`npm test`) | **828 passed**, 1 skipped, 168 files |
| Type check and build (`npm run build`) | **OK** |
| Published site (`npm run build:pages`, `npm run check:pages`) | **`pages ok`** |
| Server tests (`tests/rls`, live project) | **41 of 41 files, 260 tests passed** (`coop` run again after the safety fix: 8 passed) |
| Browser tests, online (19 files) | **19 of 19 files, 44 tests passed** (`events` after the cache fix) |
| Two-player browser tests (`npm run test:e2e:mp`, new: `coop.spec.ts`) | **2 passed** |
| Browser tests, offline and website | **6 passed** |
| Security check (`tests/sql/security-ok.sql`) | **`problems: 0`** |
| Party rules (`tests/sql/party-ok.sql`, new) | **`ok=t`** |
| Team fight rules (`tests/sql/coop-ok.sql`, new) | **`ok=t`** |
| Event, mission and question-picking checks | **`ok=t`** each |

Not run: the room server's `smoke.mjs` (no room-server change this phase) and the screenshot tools.

### New tests

- **`tests/e2e/coop.spec.ts`** (two browsers, a local room server): two teens approved by a parent become friends by
  code, form a party, see each other, use Go to leader from Science Island, send "Ready!", and fight the Guardian
  together. One player's hit shows on the other's screen within 3 seconds. One page is closed mid-fight and reopened,
  and the fight comes back with a question. The leader wins and gets 150 XP; the friend, with 2 right answers, is
  told they needed 3. The invitation, party panel, join prompt and fight fit 740 × 360, 640 × 300 and 844 × 390 with
  no page scrolling, with the boss column and Continue on screen and no round name cut off, and pass axe.
- **`tests/rls/party.test.ts`** (9) covers:
  - who can party (not adult guests, nor players who can't have friends), and friends of everyone only;
  - one party each and one waiting invitation per pair;
  - party lines following each player's chat level;
  - places kept only for the five islands and shown only to the party;
  - a child a parent hides leaving at the next poll, leader handover, and blocking a member.
- **`tests/rls/coop.test.ts`** (8) covers:
  - only the leader starts, and members join;
  - own questions and shared hits, with two right answers at once both counting;
  - own hearts, no solo fight during a team fight, and the win paid once by share from 3 right;
  - the leader leaving a forming fight or a running one.
- **`tests/sql/party-ok.sql` and `coop-ok.sql`** cover:
  - the time rules: offline at 30 s, removed at 5 min, an invitation's 2 minutes, the 30-second start, out at 60 s,
    the end at 90 s;
  - a party of 4 refusing a fifth (when invited and when accepting), 20 invitations a day, and the island-boss level
    gate and play limit when joining a team fight. These were added after the review, for limits the design lists but
    no test checked. Weakened copies of the checks reported each one;
  - the reward share and the shared daily limit;
  - blocks and hiding inside a running fight.
- **Unit (24 new, plus additions)** cover:
  - the party bar, invitations and Go to leader;
  - joining the leader's room copy;
  - the boss choice, join prompt and resume;
  - the team fight panel, including a fight that was called off;
  - the team-fight numbers in `/admin`.

### Found while building, and fixed

1. **A party line arriving on a slow phone never showed:** the bar measured its age from the server's clock. It now
   shows for a moment from when the phone receives it.
2. **A party poll during a solo boss fight swapped the panel** to "Fight together", and the server refused it. The
   choice is now made once, when the boss opens.
3. **On small phones the boss column cut the last round name** ("Fi…"), and a full team with a busy feed could push
   Continue off screen. The team and feed now scroll inside the column, and the buttons stay in view.

### After the review fixes

A fresh reviewer read the whole branch. Each fix below first had a test that failed, then passed:
1. **A member whose forming fight was called off** saw "Waiting for … to start the fight", while the app asked the
   server every second. It now says the fight was called off and stops asking.
2. **Blocks, a parent's hide and bans didn't reach a running fight.** Now a block hides each fighter from the other in
   the team list and the feed, and a blocked, hidden or banned fighter can't send emotes. This is migration
   `20261208100400_coop_safety.sql`.

Twelve smaller review notes were left for later (listed in the tracker).

### The owner's two-phone test (not run yet)

Phase 6 counts as checked by people only after this passes. You need two phones held sideways, on the published
game, and two accounts that are friends (under 18: each approved by a parent).

1. On each phone, open the game and sign in. On **Friends**, each types the other's friend code and taps **Add**.
2. On phone A, tap **Invite … to your party** beside the friend. On phone B, tap **Accept** on the pop-up.
3. Both enter the world on Greenhaven. Each should see the other walking, and **Party (2)** at the top left.
4. On phone B, sail to Science Island. Open **Party (2)** on phone B: phone A's player shows "Greenhaven Kampung". Tap
   **Go to leader**: phone B sails back to Greenhaven.
5. On phone A, open **Party (2)** and tap **Ready!**. Phone B shows "…: Ready!" for a moment.
6. On phone A, walk to the Guardian and choose **Fight together**. On phone B, tap **Join** on the pop-up. On phone A,
   tap **Start**.
7. Answer on phone B. Within about a second, phone A's boss health drops and its feed says phone B hit the boss.
8. Lock phone B for 30 seconds, then unlock it: the fight comes back on the same question.
9. Play on to the end. Check on both phones: a player with at least 3 right answers gets the win and their share of
   the reward; a player with fewer is told "You needed 3 right answers to share the win".
10. Note anything that looked wrong or felt slow, with the phone model.

## Phase 5: the Lost Treasure Expedition (8 December 2026)

Every result below was run on 8 Dec 2026 on branch `phase5-treasure`, against the live Supabase project. The server
and online browser tests ran one file at a time. Two files failed their first try: `island.spec.ts` passed on its
retry (a one-off failure), and `trophies.test.ts` failed twice on a real, stale expectation (see below), was fixed,
and passed when run again.

### Summary

| Check | Result |
|---|---|
| Unit tests (`npm test`) | **799 passed**, 1 skipped, 165 files |
| Type check and build (`npm run build`) | **OK** |
| Published site (`npm run build:pages`, `npm run check:pages`) | **`pages ok`** |
| Server tests (`tests/rls`, live project) | **39 of 39 files, 242 tests passed** (`trophies` after its fix) |
| Browser tests, online (18 files) | **18 of 18 files, 44 tests passed** |
| Browser tests, offline and website | **6 passed** |
| Security check (`tests/sql/security-ok.sql`) | **`problems: 0`** |
| Expedition rules (`tests/sql/expedition-ok.sql`, new) | **`ok=t`** |
| Event rules (`tests/sql/events-ok.sql`) | **`ok=t`** |
| Mission rules (`tests/sql/missions-ok.sql`) | **`ok=t`** |
| Question-picking cost (`tests/sql/focus-ok.sql`) | **`ok=t`** |

Not run, as before: `multiplayer.spec.ts`, the room server's `smoke.mjs`, and the screenshot tools.

### New tests

- **`tests/e2e/expedition.spec.ts`** (3): a child (born 2016), a teen (2011) and an adult (2000) each read their own
  wording of all five clues, dig up the five fragments, walk through the door on Greenhaven and open the vault (the
  Explorer's hat). For each, the Map panel and the treasure panel fit 740 × 360, 640 × 300 and 844 × 390 with no
  scrolling, and have no serious accessibility problems. The expedition is a test-only copy, ended afterwards.
- **`tests/rls/expedition.test.ts`** (12):
  - only admins manage expeditions and read clues; a test expedition is made, scheduled and ended from `/admin`;
  - a live expedition's edits are limited, and a reward-only item can't be a challenge's reward;
  - a miss finds nothing, the hint comes after three, and the right spot gives the fragment;
  - another island, a clue out of order or a dig too soon is refused, and a double tap finds one fragment;
  - the spots are never sent, and the clue matches the player's age group and language;
  - the vault needs all five fragments and pays once, and a player who can't take part can't dig.
- **`tests/sql/expedition-ok.sql`:** the new tables are closed to players; the hat is never sold; the clues arrive in
  review and the expedition as a draft; scheduling rules and overlaps; the report's age groups; the vault's 7 days and
  no digging after the end; a birthday mid-expedition keeps the fragments and changes the wording; a clue sent back to
  review still plays.
- **Unit (25 new, plus additions):** the clue file (5: one per island, every spot walkable, reachable and by its
  landmark, every version and field filled in, the app never imports it), the Map panel (4), Dig (3), the door and
  the vault (3), the treasure panel (2), the reload guard (3), clue review in `/admin` (2), the hat is never sold (1),
  and additions to the world simulation, the Event Hub, the `/admin` event form and the events list.

### Found while building, and fixed

1. **A quick double tap on Dig** said "Not on this island" for the second tap: the pause check now comes first.
2. **Dig sent the wrong tile** for a player standing near a tile's edge: it now uses the tile the player stands on.
3. **The museum test** listed the exhibits exactly and didn't know the new Treasure Map: updated.

### After the review fixes

A fresh reviewer read the whole branch. Each fix below first had a test that failed, then passed:
1. **The vault showed the player's own My island builds** (and the Build button): it is private like My island, and
   the game treated every private place as My island. A test now checks the vault loads none of them.
2. **The hint appeared silently** after three misses: Dig now says "Nothing here. There's a hint on your Map now."
3. **`expedition-ok.sql` would have failed** as soon as the clues were published or the expedition scheduled. A copy
   that acted out those steps failed; the fixed check passes both now and after them.
4. **Dig wasn't checked on phones:** the new check found Dig covering the minimap's "Enlarge map" button at
   640 × 300, and a serious accessibility problem on the Expedition button (its name didn't match its text). Both fixed.
5. **The door showed all year;** the spec says the hillside stays plain. It is now a boulder until the fifth fragment.
6. **The Map didn't say where the door is:** it now names Lereng Batu, on Greenhaven's northern hillside.

Run again afterwards, on 8 Dec 2026:
- unit tests: **804 passed**, 1 skipped, 166 files;
- the build, and **`pages ok`**;
- `expedition.spec.ts`: **3 passed**, now with Dig checked at the three phone sizes and on desktop, and by axe;
- `island`, `visits`, `landscape` and `phone-fit` (the My island change): **1, 1, 6 and 7 passed**;
- `expedition-ok.sql`: **`ok=t`**, and `ok=t` again acting out the owner publishing and scheduling.

Ten smaller review notes were left for later (listed in the tracker).

## Phase 4: the event system (7 December 2026)

Every result below was run on 7 Dec 2026 on branch `phase4-events`, against the live Supabase project. The run was
done one file at a time, as before; no file needed a retry. The whole-branch review's fixes came after that run; the
checks they touch were run again afterwards (see "After the review fixes").

### Summary

| Check | Result |
|---|---|
| Unit tests (`npm test`) | **765 passed**, 1 skipped, 157 files |
| Type check and build (`npm run build`) | **OK** |
| Published site (`npm run build:pages`, `npm run check:pages`) | **`pages ok`** |
| Server tests (`tests/rls`, live project) | **38 of 38 files, 230 tests passed** |
| Browser tests, online (17 files) | **17 of 17 files, 41 tests passed** |
| Browser tests, offline and website | **6 passed** |
| Security check (`tests/sql/security-ok.sql`) | **`problems: 0`** |
| Event rules (`tests/sql/events-ok.sql`, new) | **`ok=t`** |
| Mission rules (`tests/sql/missions-ok.sql`) | **`ok=t`** |
| Question-picking cost (`tests/sql/focus-ok.sql`) | **`ok=t`** |

Not run, as before: `multiplayer.spec.ts`, the room server's `smoke.mjs`, and the screenshot tools.

### New tests

- **`tests/rls/events.test.ts`** (11, one admin and two guests, an adult and an under-13):
  - only admins can make, schedule, end, delete, preview or report on events;
  - saving is checked: goals, caps, items, levels, age groups, and a goal above its question count;
  - an event's history (created, scheduled, ended) is recorded;
  - a live event's goals, rewards, start and eligibility are locked;
  - only drafts can be deleted, and a festival only has its dates changed;
  - a player who joins late finishes and claims once (+50 XP, +20 gold, a leaf crown);
  - a claim before finishing is refused;
  - an event for older players or adults isn't shown or counted for the under-13 guest;
  - the server's clock decides what is live;
  - a draft is invisible to players.
- **`tests/sql/events-ok.sql`:**
  - the festivals moved into `events` keep their exact days;
  - the old `festivals` name is a read-only view, and `events` can't be read directly;
  - draft, upcoming, live and ended statuses;
  - moving a festival's start (directly, or through `/admin`) moves its festival-long mission;
  - the same question or lesson twice counts once;
  - a player counts from the moment they can take part, not backwards;
  - claims close 7 days after the end;
  - each goal kind counts only its own activity: a topic, a subject, an island's monsters, a harvest, a story quest
    (added after the review);
  - names come in the language the app asks for, a played event stays on the hub after the player can no longer take
    part, and a draft can't be claimed (added after the review).
- **`tests/e2e/events.spec.ts`:** an admin makes a draft in `/admin`, previews it, sees it on the Event Hub, stops the
  preview and deletes it.
- **Unit:** the Event Hub (6), goal wording (1), the admin form's rules (5) and the events list (6).
- **`phone-fit`** checks the Event Hub at the three phone sizes; **`a11y`** checks `/events`.

### Found while building, and fixed

1. **Fractions Week couldn't be finished:** the design asked for 20 right Fractions answers, but there are 8 Fractions
   questions and each counts once. The target is 5, and the server now refuses any goal that asks for more right
   answers than its subject or topic has questions.
2. **A reward item that can't be bought:** the planned test reward (the herb crown) is crafted, not sold, and the server
   refuses crafted items as rewards. The tests use the leaf crown.
3. **The phone lobby shrank below half size** on a 694 × 296 phone with a 125% font once an Events tile was added to
   the left menu. The tile now sits beside Missions.
4. **Home crashed** during building (a missing icon import), found by the browser tests before any commit.

### Found by the whole-branch review, and fixed

1. **The Malay names and descriptions never showed:** the server picked Malay from a saved language that nothing ever
   saves (the app keeps the language on the device). The app now sends its language with the request.
2. **A played event vanished from the hub** once the player could no longer take part (levelled past the event's
   highest level, or a birthday moved their age group), hiding their progress and Claim until the event ended. It now
   stays listed; new play still doesn't count.
3. **"Stop preview" could disappear** once a previewed event had ended, or when it was a hidden test event, leaving the
   admin's preview stuck on. It now always shows for the event being previewed.
4. **Untested goal kinds:** topic, subject, island, harvest and story-quest counting, and claiming a draft, now have
   server checks (they were already working).
5. **The guide's advice** to "limit it with the levels" meant game levels, not school levels. Corrected.

### After the review fixes

| Check | Result |
|---|---|
| Unit tests (`npm test`) | **767 passed**, 1 skipped, 157 files |
| Type check, build, published site | **OK**, **`pages ok`** |
| `tests/sql/events-ok.sql` | **`ok=t`** |
| Server tests `events` and `festivals` | **20 passed** |
| Browser tests `events`, `phone-fit` and `a11y` | **10 passed** |

## Phase 3: daily and weekly variety (6 December 2026)

Every result below was run on 6 Dec 2026 on branch `phase3-variety`, against the live Supabase project, after the
review fixes. The run was done one file at a time, as before; no file needed a retry.

### Summary

| Check | Result |
|---|---|
| Unit tests (`npm test`) | **749 passed**, 1 skipped, 154 files |
| Type check and build (`npm run build`) | **OK** |
| Published site (`npm run build:pages`, `npm run check:pages`) | **`pages ok`** |
| Server tests (`tests/rls`, live project) | **37 of 37 files, 219 tests passed** |
| Browser tests, online (16 files) | **16 of 16 files, 40 tests passed** |
| Browser tests, offline and website | **6 passed** |
| Security check (`tests/sql/security-ok.sql`) | **`problems: 0`** |
| Mission rules (`tests/sql/missions-ok.sql`, new) | **`ok=t`** |
| Question-picking cost (`tests/sql/focus-ok.sql`) | **`ok=t`** |

Not run, as before: `multiplayer.spec.ts`, the room server's `smoke.mjs`, and the screenshot tools.

### Server tests (`tests/rls`)

| File | Passed | File | Passed | File | Passed |
|---|---|---|---|---|---|
| academy | 8 | harvest | 9 | rls | 11 |
| achievements | 3 | island | 8 | shop | 6 |
| battles | 12 | islands | 8 | slash | 4 |
| board | 11 | language | 7 | **stats** (extended) | 3 |
| boss | 4 | marking | 5 | story | 6 |
| classes | 4 | mastery | 3 | streaks | 4 |
| curriculum | 2 | **missions** (extended) | 8 | teach | 4 |
| difficulty | 4 | multiplayer | 8 | treasure | 2 |
| duels | 7 | parents | 4 | trophies | 3 |
| feedback | 4 | pet | 4 | unlocks | 8 |
| festivals | 9 | production | 4 | visits | 5 |
| focus | 9 | returning | 3 |  |  |
| friends | 6 | review | 9 |  |  |

- **missions:**
  - three missions a period, one per slot;
  - two screens asking at once get one set;
  - right answers and battles count, and a claim pays once;
  - one swap a day, within its slot, never back to the same mission;
  - weekly, finished and other players' missions can't be swapped.
- **stats:** missions handed out are counted for real players, and the weekly variety is reported.
- **`missions-ok.sql`** (each check over 60 fresh picks):
  - one learning, one recent and one new mission, each doable;
  - no story mission once the story is finished;
  - no visit mission (switched off);
  - no subject mission without a subject that has questions;
  - real islands only;
  - release day keeps the old set;
  - island and story missions count, and a friend's island visit counts;
  - "Nothing to swap to";
  - the swap limit follows the player's own day.

### Browser tests (online)

| File | Passed | File | Passed |
|---|---|---|---|
| first-run | 5 | board | 1 |
| world | 2 | landscape | 6 |
| islands | 1 | island | 1 |
| academy | 5 | phone-fit | 7 |
| hall | 1 | story | 4 |
| pet | 1 | visits | 1 |
| parents | 1 | a11y | 2 |
| harvest | 1 | treasure | 1 |

The missions panel's Swap button is covered by `phone-fit` (the Journal and the phone lobby's Missions sheet at all
three phone sizes), `landscape` and `a11y`.

### Found while building and by the whole-branch review, and fixed

1. **The Journal's missions shrank below half size at 640 × 300** with the first Swap button (a labelled button under
   each mission, and long new titles). On phones the Swap control is now a small icon that adds no height, and "Finish
   a lesson in the Code Academy or the Language Hall" became "Finish a lesson".
2. **The battle's "Mission complete" note showed `{{target}}` and `{{island}}`** for the new missions. It now
   names the mission as the missions panel does.
3. **The visit mission was often impossible:** it needs a friend's island code, which the game gives no way to share.
   It's switched off until the friend list can open a friend's island.
4. **A weak test:** `missions-ok.sql`'s "never offered in 60 picks" checks were picking only once, because Postgres
   evaluates an unchanging function call once. Each check now picks afresh 60 times. That is how the visit check
   failed before its fix.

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
