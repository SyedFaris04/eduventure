# Phase 5: the Lost Treasure Expedition — design

Date: 7 December 2026. Roadmap: [IMPROVEMENT_ROADMAP.md](../../IMPROVEMENT_ROADMAP.md), Phase 5. Feature card E4 is in
[PRODUCT_AUDIT.md](../../PRODUCT_AUDIT.md), section 11. It builds on the event system,
[the Phase 4 design](2026-12-07-event-system-design.md) and [EVENT_SYSTEM.md](../../EVENT_SYSTEM.md).

## Intent

The first signature event: a treasure hunt across the five islands. Each clue is an educational puzzle whose answer is
a place. The player works it out, walks there and digs. Each right dig gives a map fragment. Five fragments reveal a
door on Greenhaven to a hidden vault, where the treasure waits.

It was chosen as the first signature event because:
- it plays the same for 5 players or 5,000;
- every clue is a solved problem: learning and exploring at once;
- it needs only the Phase 4 event system.

**Success** (roadmap): completion rate per age group, and players returning during the event.

## Goals

- **An expedition kind of event,** scheduled in `/admin` and shown on the Event Hub like the other events.
- **Five clues, one per island, in a fixed order:** Greenhaven, Science Island, Mathematics Mountains, Technology
  City, the Language Kingdom.
- **Each clue has one answer spot,** the same for everyone. Its wording comes in three versions: under 13, 13 to 17,
  and 18 and over. Each version has a hint.
- **Dig:** the server checks each dig against the current clue's spot, records fragments, and shows the hint after
  three wrong digs.
- **The vault:** a small private place, reached through a door on Greenhaven that appears for a player who has all
  five fragments. Opening its chest pays the reward once.
- **Rewards:** an Explorer's hat to wear, and a fifth Knowledge Museum exhibit.
- **Clues are content:** written in a file, checked by tests, reviewed and published in `/admin`. The expedition
  can't be scheduled until every clue is published.
- **An `/admin` report per age group,** for the success measures.
- **`EVENT_SYSTEM.md` updated,** and a decision recorded (#94).

## Non-goals

- **No XP or gold** from the expedition: the roadmap asks for cosmetic rewards.
- No leaderboard, no "first to finish", no co-op, no shared clues.
- No new islands. The vault is the only new place.
- Clues can't be written or edited in `/admin`. They are content files, like questions and lessons.
- At most one expedition is live at a time.
- No notifications.

## Anti-goals (failures even if it works)

- **The answer spots reach the app** before the player has found them: in the network, the code or the map data.
- **A clue that's wrong:** its spot doesn't match its words, or the spot can't be walked to.
- **A clue too hard for its age group** with no way forward. The hint, the per-age wording and your review are there to
  prevent it.
- **The reward paid twice,** or paid without all five fragments.
- **FOMO pressure:** countdowns or "last chance" messages. The hub shows end dates, as for every event.
- **The live festival or the Phase 4 events break.**

## Constraints

- The standing rules in `CLAUDE.md`:
  - rewards only through `security definer` functions;
  - every DB change is a migration;
  - rules on the server;
  - age rules on the server;
  - every button works;
  - no fake players.
- **The question rules apply to clues:**
  - a clue is published only after a person approves it;
  - every clue has a source, a licence and a learning objective;
  - its answer is never readable by the app before it is found.
- **Text:**
  - the game's own words (buttons, panels, messages) are in all 7 languages;
  - a clue's text and hint are in English and Malay; the other five languages show the English, as event names do
    (Phase 4).
- Every new screen and the vault fit 740 × 360, 640 × 300 and 844 × 390 without page scrolling, and pass the axe check.
- Server tests for every new and changed function; `tests/sql/security-ok.sql` stays at `problems: 0`.
- Test sign-ins pass `test: true` (decision #84).

## Approaches considered

**How a clue is solved (owner chose).**
- **Find the place (chosen).** The clue's answer is a spot. The player works it out, walks there and digs.
- Answer, then fetch. A question the server marks, then the place is shown. Easier to write, but the place is given,
  not worked out.

**The final hidden room (owner chose).**
- **A small new place (chosen).** A door on Greenhaven opens into a treasure vault.
- A spot on an existing island: cheaper, but it feels like a sixth clue.

**How it's built (one sensible way, agreed).**
- **On the Phase 4 event system (chosen).** The expedition is a new kind of event. Its clues are content with their
  answers kept on the server.
- Rejected: reusing the story quests. They have no dates, no Event Hub entry, and no wording per age group.
- Rejected: clues inside the app. Anyone could read the answer spots in the game's code.

## Design

### The player's expedition

```
Event Hub   Lost Treasure Expedition · until 2 Jan · Fragments 2 / 5      [Continue]
               ↓ opens the world, where the Map panel shows:
┌ Map ─────────────────────────────────────────────┐
│ [1 ✓] [2 ✓] [3 ?] [4 ·] [5 ·]                    │
│ Clue 3 · Mathematics Mountains                   │
│ "Long before calculators, people here counted    │
│  with beads on rods. Find the gate built like    │
│  one and dig just past it."                      │
│ Hint (after 3 wrong digs): ...                   │
└──────────────────────────────────────────────────┘
HUD on the clue's island: [⛏ Dig]   → "Nothing here." / "You found map fragment 3!"
```

1. **Starting.** A live expedition shows on the Event Hub with its end date and the fragments found. **Continue**
   opens the world. An "Expedition" button in the HUD (shown while one is live) opens the **Map** panel at any time.
2. **The Map panel** shows:
   - the five fragments (found ones drawn in);
   - the current clue: its island, its text in the player's age version and language, and the hint once unlocked.

   It never shows a spot.
3. **Dig.** A Dig button shows in the HUD while the player is on the current clue's island. It sends the player's tile.
   - Within 1 tile of the spot (the 3 × 3 around it): a fragment, and the next clue.
   - Otherwise: "Nothing here." After 3 wrong digs on that clue, the hint shows.
4. **The door.** With all five fragments, the Map shows the whole map and where the door is on Greenhaven. The door
   appears there for that player only: before that, the hillside is plain.
5. **The vault.** "Enter the vault" moves the player into the vault, a small private place with a short fade (no boat
   ride). Inside:
   - the treasure chest: "Open the treasure" pays the reward once and shows it (the hat, with "Wear it", and the new
     museum exhibit);
   - a way back to Greenhaven.

   The vault stays open to a player who has opened it, until the event ends.
6. **After the end.**
   - The expedition moves to "Past events" with the fragments found ("3 of 5").
   - Digging stops at the end.
   - A player with all five fragments can still open the vault for 7 days after the end, the same claim window as
     other events.

### Clues

- **One per island, in a fixed order:** Greenhaven, Science Island, Mathematics Mountains, Technology City, the
  Language Kingdom. All islands are open to every level, so nobody is blocked.
- **Each clue points at something the player can see:**
  - a landmark that island has only once (the abacus gate, the sundial, the robot statue, the scroll tree);
  - or a named area (its name shows in a banner on arrival);
  - or a character.
- **The spot is within 2 tiles of that landmark,** walkable and reachable on foot from the island's jetty.
- **Three versions, the same spot.**
  - Under 13: direct, at primary-school level (KSSR).
  - 13 to 17: secondary level (KSSM).
  - 18 and over: harder.

  A player with no birth year gets the under-13 version, as everywhere else. If a birthday changes a player's group
  mid-expedition, the wording changes and their progress stays.
- **Each clue carries:**
  - the subject and a learning objective;
  - the source and licence;
  - a written solution (why the words lead to that spot), for the reviewer;
  - each version's text and hint, in English and Malay.
- **A worked example** (Mathematics Mountains, the abacus gate; the builder writes the rest):
  - under 13: "Long before calculators, people here counted with beads on rods. Find the gate built like one and dig
    just past it."
  - 13 to 17: "On this counting frame, each upper bead is worth five and each lower bead one. Find the gate shaped
    like it and dig beyond it."
  - 18 and over: "Find the gate shaped like the soroban's older cousin, two beads above the bar, five below. Dig
    where you pass through it."
  - hint: "Look for the big gate with beads, near the middle of the mountain."
- **A content file,** `content/expeditions/lost-treasure.json`, holds the expedition: its id, name and description
  (English and Malay), and its five clues. `npm run gen:expedition` writes a new migration from it, as
  `gen:questions` does.
- **Review.**
  - Clues start "in review". An `/admin` "Expedition" section lists each clue with every version, its spot, landmark,
    solution, source, licence and objective, for reviewers.
  - A reviewer publishes each clue.
  - A fix is a file edit, which sends the clue back to review.

### Rewards

- **An Explorer's hat:** a new accessory, never sold in the shop (a new `reward_only` flag on shop items). It needs a
  3D model on the character, like the other hats. An event made in `/admin` can't give it either: `admin_save_event`
  refuses it as it refuses crafted items.
- **A fifth museum exhibit, "the Treasure Map":** free on My island once the player has the new "Treasure Seeker"
  achievement, which counts an opened vault. This works the way the four learning exhibits do (decision #66).
  - It is added through `content/island-items.json` and `npm run gen:island`.
  - It needs a model in `src/world3d/props/islandProps.ts` and a name in the 7 languages.
  - The achievement needs its name in the 7 languages too.
- **No XP or gold.** If the player already owns the hat, opening the vault still counts for the achievement.

### Server

- **Events:** a new kind `expedition`, with an `expedition` column naming its content.
  - Its name and description come from the content, in English and Malay.
  - `/admin` changes only its dates and who can take part (levels, age groups). Once it is live, only its end can
    change, as for a live challenge.
  - It can be previewed, scheduled and ended like a challenge.
  - Phase 4's rule for who can take part (`event_eligible`: published, levels, age groups, test events for test
    accounts, an admin's preview) applies to expeditions too.
  - **Scheduling is refused until every clue is published:** "Every clue must be published first". A test-only
    expedition is the exception: only test accounts can see it, so the tests can run while the real clues wait for
    review.
  - Preview works with clues in review, so the owner can play it before publishing.
- **Clues** live in a table players can't read. Reviewers and admins read them in `/admin` through policies, as they
  do questions.
- **Progress:** a player's fragments (when each was found), wrong digs per clue (for the hint), the last dig's time,
  and the Malaysia days they dug on (for the return measure).
- **Functions:**
  - **`my_expedition(p_lang)`:** the live (or previewed) expedition for the caller. It returns:
    - its id, name and end;
    - the fragments found;
    - the current clue's island, text and hint (once unlocked), in the player's age version and the asked language;
    - complete;
    - vault opened.

    It never returns a spot until all five are found. It then returns the door's place only, which is fixed in the
    map, not secret.
  - **`dig(p_event, p_place, p_x, p_y)`:**
    - checks: signed in, the event live or previewed, the player can take part, the place is the current clue's
      island, and at most one dig every 2 seconds ("Too fast");
    - a right dig records the fragment and returns the next clue;
    - a wrong dig adds a wrong dig and returns the hint once it is unlocked;
    - it never says how near a wrong dig was.
  - **`open_vault(p_event)`:**
    - needs all five fragments, during the event or up to 7 days after its end;
    - pays the hat (`player_items`, on conflict do nothing) and the achievement;
    - pays once (Phase 4's `event_rewards`, with an advisory lock);
    - returns what was given.
  - **`my_events`** lists the expedition on the Event Hub, with its fragments found.
  - **`admin_event_report`** for an expedition gives each age group's numbers, real players only:
    - started (1 fragment or more);
    - finished (vault opened);
    - came back (dug on 2 or more days).
- **The test expedition:** tests make a `test_only` expedition event that uses the same clues, so they never touch the
  real one.
- **The first expedition** is created as a draft by its migration. You schedule it from `/admin` once you have
  reviewed and published the clues.

### The vault and the door

- **The vault:** a new private place, about 12 × 12. It has stone floor and walls, lanterns, the treasure chest and
  the way out. It has no monsters, harvesting, camp, festival decorations or multiplayer room, like My island. It is
  not on the boatman's list: only the door leads there.
- **A player who can't use the vault isn't left in it.** The game remembers the last place, so a player could reload
  into the vault after the event has ended. If the vault isn't open to them (not finished, or the event over), loading
  it takes them to Greenhaven.
- **The door:** a new prop on Greenhaven's hillside. It is drawn only for a player with all five fragments of the
  live expedition, the way the knowledge crystals change with the story.
- **New 3D models:** the door, the vault's walls, the big chest (it may reuse the treasure chest, larger) and the hat.

## Done when

- **The roadmap's tests:**
  - **a player of each age group finishes it in the browser test.** Three test players (under 13, 13 to 17, 18 and
    over) each find every fragment on a test expedition, enter the vault, open it, and see their age group's clue
    text and the hat;
  - **every clue has a checked solution.** A unit test checks every clue in the content file:
    - its island and order;
    - its spot is walkable, within 2 tiles of its landmark (which that island has), and reachable from the jetty;
    - every version's text and hint in English and Malay;
    - the source, licence, objective and solution.
- **The server tests** show that:
  - wrong and right digs work, out of order or too fast is refused, and the hint comes after 3;
  - the spots are never returned;
  - the vault needs five fragments and pays once;
  - ended and ineligible are refused, and the clue matches the age group (no birth year gives the under-13 version);
  - players can't read clues, and reviewers can;
  - scheduling is refused until every clue is published;
  - the report counts per age group.
- `tests/sql/security-ok.sql` reports `problems: 0`.
- `phone-fit`, `landscape` and `a11y` cover the Map panel, the Dig button and the vault.
- The full check as in Phase 4: unit, build, Pages, every server and online browser test file, and the SQL checks.

## Calls I made (the owner can overrule)

1. The order: Greenhaven, Science Island, Mathematics Mountains, Technology City, the Language Kingdom.
2. A dig counts within 1 tile of the spot (a 3 × 3 area), and one hint per clue after 3 wrong digs.
3. One dig every 2 seconds at most. The server can't see where a player stands (as with chests), so a script could
   guess spots; with cosmetic rewards that is accepted.
4. **The rewards:** the Explorer's hat and the Treasure Map exhibit (through the "Treasure Seeker" achievement), and
   no XP or gold.
5. Clue text in English and Malay; the other languages show the English.
6. Unfinished maps keep their fragments on record, but give nothing after the end. Finishers can open the vault for
   7 days after the end.
7. One expedition live at a time; the door is on Greenhaven.
8. The first expedition starts as a draft. **Its dates are yours to set** when you schedule it.

## Left to the builder

- The exact spots, landmarks and areas, and the clue wording, all reviewed by the owner before publishing.
- The vault's layout and the door's tile on Greenhaven.
- The 3D models for the hat, the door and the vault, in the game's style.
- Table and column names, the HUD icons, and the Map panel's layout within the size rules.
- How the browser test reaches each spot: it may use the existing test hook that sets where the player starts
  (`window.__place`, as `treasure.spec.ts` does).
