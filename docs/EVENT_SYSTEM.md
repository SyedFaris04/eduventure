# The event system

How to run events in EDUVENTURE without a new release: what an event is, how to make one in `/admin`, and the rules the
server enforces. Decision #93; the design is in
[the Phase 4 design](superpowers/specs/2026-12-07-event-system-design.md).

## What an event is

There are two kinds, in one list in `/admin` → **Events**.

- **Challenges:** made in `/admin`. A name and description (English and Malay; the other five languages show the English),
  a start and an end, who can take part, up to 3 goals and a reward.
- **Festivals:** the five festival kinds (school holiday, Chinese New Year, Hari Raya, Merdeka, Deepavali). Each has its
  own missions, tokens, stall and decorations in the game's code, so a festival can't be made in `/admin`. Its dates can
  be changed there.

Players see events on the **Event Hub** (`/events`, linked from Home, the phone lobby and the Journal):
- events on now, with each goal's progress and the reward;
- the next three coming up, with their start date;
- their own past events, with Claim while the claim window is open.

The hub shows end dates, never countdowns or "last chance" messages.

## Making a challenge

1. `/admin` → **Events** → **New event**.
2. Fill in:
   - **name and description** in English and Malay;
   - **start and end**, in Malaysia time. The end is not included: an event from Monday 00:00 to the next Monday 00:00
     runs for seven days;
   - **levels:** lowest, and highest (blank for none);
   - **age groups:** under 13, 13 to 17, 18 and over (a player with no birth year counts as under 13);
   - **up to 3 goals,** each an activity and a target (1 to 200);
   - **the reward:** XP, gold and an optional shop item.
3. **Save draft.** A draft is seen by nobody.
4. **Preview** shows the event on your own account as if it were on: it appears on your Event Hub, and your own play
   counts. **Stop preview** when done. Previewing never affects players.
5. **Schedule** publishes it. Players who can take part see it under "Coming up", and from its start under "On now".

### The goals

| Activity | Counts | Once per |
|---|---|---|
| Right answers | any right answer (battles, bosses, harvesting, teaching the pet) | question |
| Right answers in a subject | a right answer in that subject | question |
| Right answers in a topic | a right answer in that subject and topic | question |
| Battles won | a won battle | battle |
| Battles won on an island | a won battle against that island's monsters | battle |
| Harvests | a harvest | harvest |
| Lessons finished | a finished Code Academy or Language Hall lesson | lesson |
| Story quests finished | a finished story quest | quest |

- **Once per source:** the same question answered right twice counts once, and a replayed lesson counts once. So a
  goal of 20 right answers needs 20 different questions.
- **Only while the player can take part:** play before the start, after the end, or while the player is below the
  lowest level doesn't count, and nothing is counted backwards. A player who reaches the level on day 3 counts from then.
  A player who stops being able to take part (say, levels past the highest level) keeps the event on their hub, with
  their progress and Claim, but new play no longer counts.
- **No join button:** everyone who can take part counts automatically, however late they start.
- **Story quests run out:** a player who has finished the story has no quests left, so a story-quest goal suits newer
  players.
- The form offers only subjects and topics that have questions (with how many), and islands with monsters. The
  server refuses a goal that can't be done, including one that asks for more right answers than the subject or topic
  has questions ("Only 8 questions there").
- **Topics depend on the player's school level:** players are only asked questions for their own school level, so a
  topic goal can be impossible for some players. Fractions has 8 questions: 7 primary and 1 lower secondary. Check the
  topic's questions before aiming an event at everyone. An event can't be limited by school level (the form's levels
  are game levels); the nearest is the "under 13" age group, roughly primary school.

### The caps

Checked by the form and again by the server:
- at most **3 goals**;
- at most **300 XP and 150 gold** (about a week of missions);
- at most **one item,** from the gold shop (not a festival or crafted item).

### Rewards and the claim window

- When every goal is reached, the player sees **Claim reward** on the hub.
- The reward is paid **once:** XP, gold, and the item if they don't already own it.
- Claims are open until **7 days after the end** (or after **End now**). After that the reward can't be claimed.
- A player who finished the event keeps their claim even if they have since levelled past the event's highest level.

## Changing, ending and deleting

- **Draft or upcoming:** everything can be changed.
- **Live:** only the **end** and the wording (names and descriptions) can change. Goals, rewards, the start, the levels
  and the age groups are locked, so nobody's progress or reward changes under them.
- **Ended:** nothing can change.
- **End now** ends a live or upcoming challenge at once. Players can still claim for 7 days.
- **Delete** is only for drafts. A published event is never deleted; end it instead.

## Reviewing an event

**Report** on an event shows:
- the players taking part, how many finished and how many claimed (real players only; test accounts are left out);
- how many reached each goal;
- the event's history: created, edited, scheduled, previewed, ended, with the time.

Every change made in `/admin` is recorded in the history (the `audit_logs` table).

## Festivals in the system

- The festivals are rows in the `events` table. The old `festivals` table is now a read-only view of those rows.
- **Change a festival's dates** in `/admin` → **Events** → **Edit:** a first day and a last day, in Malaysia time. Its
  festival-long missions move with its first day, so players keep their progress. Do this to confirm Raya and Deepavali
  once the dates are announced.
- A festival can't be ended early with **End now:** change its last day instead.
- **Preview** shows a festival's decorations, missions and stall on your account. **Reset my festival progress** (shown
  while previewing a festival) removes your own missions and items for it and sets your festival tokens to 50.
- **Next year's festivals** are added as new festival rows in `events` by a migration (kind `festival`, the festival
  kind, start and end at 00:00 Malaysia time, `published_at` set).

## Expeditions

An expedition (decision #94) is a clue hunt across the five islands: five clues, each naming a spot near a landmark.
The player reads the clue in the **Map** panel, walks there and taps **Dig**. A right dig gives a map fragment and the
next clue; after 3 wrong digs the clue's hint appears. With all five fragments, a door opens in Greenhaven's Lereng Batu
hillside (the north-east, against the trees). Inside the vault, the treasure gives the Explorer's hat, the Treasure
Seeker achievement and the Treasure Map exhibit for My island's museum.

**Writing clues.** Clues live in `content/expeditions/<name>.json`, not in `/admin`. Each clue has:
- an island, a spot (a walkable tile within 2 tiles of the landmark) and a landmark (a prop or a villager);
- a subject and a learning objective, a source and a licence;
- a written solution: why the words lead to that spot, for the reviewer;
- three versions (under 13, 13 to 17, 18 and over), each with English and Malay words and a hint.

Then run `npm run gen:expedition`: it checks the file and writes a migration (push it). The tests check that every spot
is walkable, reachable from the jetty and within 2 tiles of its landmark, and that every version and field is filled in.

**Reviewing and publishing.** `/admin` → **Expedition clues** lists each clue with every version, its spot, landmark,
solution, source, licence and objective. Educators can read them; an admin presses **Publish** on each. Editing a clue
in its file and running `gen:expedition` again sends it back to review.

**Scheduling.** The expedition is a row in `/admin` → **Events** ("Expedition: <name>"). **Edit** sets only its dates,
levels and age groups (its name, clues and rewards come from its file). **Schedule** refuses until every clue is
published, and refuses a second expedition at the same time. Once it is live, only its end can change. **Preview** works
with clues still in review, so you can play it first: dig on each island, walk through the door and open the vault.

**After it ends:** digging stops at the end; a player with all five fragments can open the vault for 7 more days.

**The report** (**Report** on its row) gives each age group's real players: started (dug at least once), finished
(opened the vault) and came back (dug on two or more days).

**The first expedition,** "Lost Treasure Expedition" (`lost_treasure_2026`), is a **draft** for 21 December 2026 to
3 January 2027, with its five clues in review:

| Clue | Island | Landmark | Subject |
|---|---|---|---|
| 1 | Greenhaven | the well | science |
| 2 | Science Island | the scientist | science |
| 3 | Mathematics Mountains | the abacus gate | mathematics |
| 4 | Technology City | the robot statue | computer science |
| 5 | Language Kingdom | the Language Hall | languages |

Read each clue in `/admin`, publish them, check the dates, preview it, and **Schedule** it when you're ready.

## Checking an event before it starts

1. Save it as a draft and **Preview** it.
2. Open `/events`: check the name, description, goals and reward, in English and (switch the language) Malay.
3. Play a little: answer some questions or win a battle. The goals' progress should rise.
4. **Stop preview,** then **Schedule.**

## Test events

The automated tests make events marked **test only**. Only test accounts can see or play them, so real players never
do. `/admin` hides them unless **Show test events** is ticked.

## The first event

"Fractions Week" is saved as a **draft** (14 to 20 December 2026):
- answer 5 Fractions questions correctly;
- win 5 battles on Mathematics Mountains;
- finish 2 lessons.

It pays 100 XP, 50 gold and a leaf crown, and is open to every age and level.

The design asked for 20 Fractions answers, but there are only 8 Fractions questions and each counts once, so the
target is 5. Most Fractions questions are primary, so in practice this is an event for primary players. Add Fractions
questions to raise the target or widen it.

Check its dates, preview it, and **Schedule** it when you're ready: publishing is your decision.
