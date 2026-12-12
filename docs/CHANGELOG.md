# Changelog

Changes players, parents, teachers or the owner can notice, newest first. The full history of each session is in
[TRACKER.md](TRACKER.md); the reasons are in [decisions.md](decisions.md).

## 12 December 2026: class challenge fixes

### Fixed
- **Class challenges:** a student who finished a challenge but whose class was then closed, or who left the class,
  used to see "Finished" with no Claim button and no reason. The card now says why the reward can't be claimed.
- **Behind the scenes:** right answers no longer make the server look through every event ever made, and another
  class's challenge no longer makes everyone's answers count for events. Nothing players see changes. This keeps
  answering quick as more schools join.
- **Removing a teacher's account** in the Supabase dashboard no longer fails once a student has claimed a reward from
  one of their class challenges. The challenge goes with the teacher; students keep the XP and gold they were paid.

## 12 December 2026: small fixes to the sign-in check

### Fixed
- **Sign-in check** (switched off until launch):
  - Cloudflare's box now uses the language chosen in the game, not the browser's.
  - With a keyboard or a screen reader, the box takes focus and the page behind can't be reached until it's done.
  - If the check can't be completed, the message says so instead of "Something went wrong". That happens when
    Cloudflare can't be reached, or on a page left open since before the check was switched on.

## 12 December 2026: Phase 10 (release preparation)

### Added
- **Sign-in protection ready for launch** (decision #99). Starting as a guest, signing up, logging in and asking for
  a new password can run a quick Cloudflare check that you're a person. Most players never see it. It stays switched
  off until the owner turns it on on launch day.
- **Release checklist:**
  - a launch-day list, in order;
  - real-phone steps for everything added since Phase 1;
  - today's status of each launch item.

### Changed
- **Class challenges:** the line under a class goal now reads "Players who have helped: N". It used to read
  "1 classmates have helped", which also counted you.
- **Privacy page** (12 Dec): names the sign-in check.

## 9 December 2026: Phase 9 (the owner's numbers)

### Added
- **For the owner,** `/admin` → Player numbers has three more parts (decision #98):
  - **Events:** for each festival, challenge or Lost Treasure, who took part out of who played during it, and who
    finished;
  - **Learning gains:** topics that moved up to Improving, Confident or Mastered each day, and per player;
  - **Frame rates:** how smoothly the 3D world runs on players' own phones, tablets and computers, by graphics setting.
- **Privacy page:** says the game counts how smoothly the 3D world runs, as totals that never name anyone.

## 9 December 2026: Phase 8 (class challenges)

### Added
- **Class challenges** (decision #97): on the Teacher page, set your class a challenge in a couple of taps:
  - **everyone's challenge** (each student answers N questions right in a subject or topic);
  - or a **class goal** (the class reaches a total together).
- **For students,** it's in the Event Hub with their progress. A class goal shows the class total and how many
  classmates have helped, never who. Finishing gives 100 XP and 50 gold, one class reward a week.
- **Only winnable challenges:** the form offers only topics with enough questions, each with its count, and a
  target can't be more than the questions there. After a challenge ends, its results stay on the card.
- **For the owner:** `/admin` → Player numbers counts class challenges.

## 9 December 2026: clean-up after Phases 6 and 7

### Fixed
- **Team boss fights:**
  - an answer just after a teammate's winning hit no longer shows an error;
  - "You're out" says why;
  - "Fight alone" after nobody joined starts the solo fight at once;
  - the level-up shows after a teammate's final hit;
  - the join pop-up no longer appears before you've really arrived;
  - Cancel at the last second no longer leaves the leader in the fight.
- **Parties:**
  - inviting someone who isn't your friend only says so;
  - a blocked player's party lines disappear.
- **Explorer's notebooks:**
  - an open notebook closes when you leave the world;
  - page turns are announced to screen readers;
  - the page's language is marked;
  - small wording fixes.

## 9 December 2026: Phase 7 (explorer's notebooks)

### Added
- **Explorer's notebooks** (decision #96): every island has an islander's notebook on a reading stand beside a
  landmark. Walk up and tap **Read** for page 1; the other four pages open as you answer different questions right in
  that island's subjects (5, 15, 30 and 50). Read them in the Journal's new **Lore** tab.
- **Rewards for learning:** page 3 of each notebook gives your pet a charm from that island; finishing a notebook adds
  its keepsake to your Knowledge Museum. Finish all five for **Lore Keeper**.
- **For the owner:** `/admin` → **Lore pages** to read each page in English and Malay with its sources, and publish it
  (or send it back to review). Players see a page's words only once it is published; all 25 are waiting.

## 8 December 2026: Phase 6 (parties and the team boss fight)

### Added
- **Parties** (decision #95): invite a friend from **Friends** or the **Party** button in the world. Up to four friends
  (each must be friends with all the others) see where each other is, tap **Go to leader** to sail to the leader's
  island, and send ready-made party lines ("Ready!", "Come to the boss"…). Leave any time.
- **The team boss fight:** a party leader at an island's boss can choose **Fight together**. Party members on that
  island get 30 seconds to join. Everyone answers their own questions with their own 3 hearts, and every right answer
  hits the one boss. A win pays each fighter with at least 3 right answers their share of the boss reward (the full
  reward from 8 right), once a day per boss, solo or together.
- **Better together**, a new achievement for a first team win.
- **For the owner:** `/admin` → **Player numbers** counts team fights started, won, lost and abandoned.

### Changed
- **Privacy:** while you are in a party, its members see which island you are on (and only then).

## 8 December 2026: Phase 5 (the Lost Treasure Expedition)

### Added
- **Expeditions** (decision #94): a clue hunt across the five islands. Read each clue in the **Map** panel (its words
  suit your age group), walk to the place it describes and tap **Dig**. Five map fragments open a door on Greenhaven's
  hillside, and the vault behind it holds the **Explorer's hat**, the **Treasure Seeker** achievement and the
  **Treasure Map** exhibit for your museum. A hint appears after three wrong digs.
- **The Event Hub** shows an expedition with its fragments and a Continue button.
- **For the owner:** `/admin` → **Expedition clues** to read and publish each clue, and the expedition in **Events**
  (dates, levels and age groups; a report per age group). Guide: [EVENT_SYSTEM.md](EVENT_SYSTEM.md) → Expeditions.
- **The Lost Treasure Expedition** (21 December to 3 January) is saved as a draft, its clues waiting for review.

## 7 December 2026: Phase 4 (event foundation)

### Added
- **Events** (decision #93): the **Event Hub** (`/events`, from Home, the phone lobby and the Journal) shows what's on
  now with each goal's progress, what's coming up, and your past events. Finish every goal and claim the reward (XP,
  gold, and sometimes an item) up to 7 days after the event ends. End dates only, never countdowns.
- **For the owner:** `/admin` → **Events** to make a challenge (name and description in English and Malay, dates, who
  can take part, up to 3 goals, a capped reward), preview it on your own account, schedule it, end it early, and see a
  report with its history. Guide: [EVENT_SYSTEM.md](EVENT_SYSTEM.md).
- **"Fractions Week",** the first event, is saved as a draft for the owner to check and schedule.

### Changed
- **Festivals are events too:** their dates are changed in `/admin` → Events instead of the Supabase table editor.
  The year-end school holiday and the four scheduled festivals carry on unchanged.
- **The festival preview** in `/admin` moved into the events list (Preview, and Reset my festival progress).

## 6 December 2026: Phase 3 (daily and weekly variety)

### Added
- **Your own missions:** each day and each week the game picks three for you (decision #92):
  - one learning mission (right answers, or answers in one of your subjects);
  - one from what you've been doing lately;
  - one you haven't tried this week.

  They're always ones you can actually do.
- **New kinds of mission:** defeat monsters on a particular island, harvest, finish a lesson (or several in a week),
  and answer questions in one subject over the week.
- **Swap:** trade one unfinished daily mission a day for another.
- **`/admin`** shows how many daily missions players finish, and how many kinds of activity each player does in a
  week.
- **[REWARD_ECONOMY.md](REWARD_ECONOMY.md)** replaces the 30 November economy review, with every number rechecked
  and the streak wording checked against the healthy-engagement rules (no changes needed).

### Changed
- **Missions pay the same as before:** a day's three pay 75–80 XP, a week's 290–320. "Answer 5 questions in a
  subject" now pays 25 XP and 12 gold, like the other daily missions.
- **No more "Finish 3 story quests" once the story is finished.**
- **The battle's "Mission complete" note** names the mission properly for every kind.

## 5 December 2026: Phase 2 (educational intelligence)

How it all works, in plain words: [LEARNING_SYSTEM.md](LEARNING_SYSTEM.md).

### Added
- **"Next for you":** one suggested topic and why (due for revision, weakest topic, next in a path, or something new),
  on Home, the phone lobby, My learning, the end of a battle and the end of a lesson. **Go there** sails to the topic's
  island, and its questions come up 4 times as often until the end of the player's day or 5 answers (decision #90).
- **The battle's end card** shows how many answers were right, up to 3 topics with their level ("↑" when it went up),
  one topic to revise, and **Focus on this**. A lesson's end shows how many steps were right first time.
- **Duel answers count as practice:** once per question a day, with no XP, gold or rating from it (decision #91).
- **The Knowledge Tree** shows which paths usually come first and marks the suggested topic **Next**. Every topic opens
  a sheet with its level, revision date, learning objectives, class quests and **Focus on this**.
- **Parents** see their child's topics at each of the six mastery levels, by subject, and the child's next topic. The
  child is told that their parent can see this.
- **Teachers** get a Mastery view: a students-by-topics grid for each subject, and a CSV download (on the website;
  the Android app points there).
- **`/admin`** counts players who follow a suggestion, and who come back to a weak topic within 7 days.

### Changed
- **The Knowledge Tree never locks:** a topic whose topic before isn't Improving yet says "Best after…" instead of
  "Opens when…", and it can still be opened and focused.
- **My learning's old "Recommended next" box** is replaced by the "Next for you" card.
- **On a sideways phone, a battle's end card** comes first, above the last question.

## 5 December 2026: Phase 1 (reliability and public readiness)

### Added
- **Terms of use** at `/terms`, in English and Malay. It's linked beside Privacy in the game and in the website footer
  (decision #87).
- **Player numbers in `/admin`** for the owner: real players day by day, with test accounts left out (decision #85).
- **A daily clean-up** that deletes friend messages older than 30 days (decision #86).
- **A repeatable security check,** `tests/sql/security-ok.sql`, and a release checklist with a real-phone test.
- **`/admin` lesson review:** a "Publish unit" button, and a count of published lessons.

### Changed
- **Only reviewed content reaches players:** the owner published all 144 lessons, and the draft switch is off.
- **The privacy page** now covers friends, friend chat, the arena leaderboard, island visits, the room server, the time
  zone and the owner's totals.
- **Accounts made by automated tests are marked,** so they can be left out of counts (decision #84).
- **World Settings on a sideways phone** shows three columns. The camera-turning speed moved beside the other
  controls.

### Fixed
- **The Journal's missions:** on a sideways phone, a festival's missions made the panel shrink to an unreadable size.
  The lists now page three at a time.
- **The festival chip in the world:** its spoken name now starts with the words it shows (accessibility).
- **World Settings** shrank to a third of its size on small phones with a large font.
- **The welcome page** crashed if its 3D hero failed to download (a patchy network, or a tab left open across a
  release). The page now keeps working without the hero.
