# Phase 7: explorer's notebooks (lore books) — design

Written 9 Dec 2026 for the builder of Phase 7 of [the improvement roadmap](../../IMPROVEMENT_ROADMAP.md) (W1, the
small world additions). The owner chose every point marked **(owner)**; the rest are my calls, listed at the end so the
owner can overrule them.

## Intent

**(owner)** "Make the islands feel alive and reward learning." Each place in the game gets an explorer's notebook to
find. Finding it gives the first page; learning that island's subject opens the rest. Halfway through, the player's pet
earns an accessory from that island; the finished book gives a keepsake for My island. The three W1 items (lore books,
pet accessories at learning milestones, new decorations) become one loop: explore, learn, collect.

## Goals

- **Five notebooks, five pages each** (25 pages): Greenhaven, Science Island, Mathematics Mountains, Technology City and
  Language Kingdom.
- **Explorer's notebooks (owner):** each book is the journal of someone who lived on that island, mixing their story
  with true facts about its subject. Every fact carries a source.
- **Find, then learn to read on (owner, option B):** page 1 opens when the player finds the book; pages 2 to 5 open as
  the player learns the island's subject, counted by the server.
- **A pet accessory at page 3 and a My island decoration at page 5 (owner)**, one of each per book: 5 accessories and
  5 decorations, earned only this way.
- **Reviewed first (owner):** pages arrive "in review"; the owner reads and publishes each in `/admin`. No page text
  reaches a player before it is published.
- **Content files, the server decides (owner, approach 1).**

## Non-goals

- The island showcase and competitions (the roadmap keeps them for staffed moderation).
- Questions on pages (option C, dropped by the owner), audio narration, more books, new subjects.
- Page text in the other five languages: pages are English and Malay, like the expedition clues; the other languages
  show the English. Interface words are in all seven.
- Changes to the room server.

## Anti-goals (failures even if it works)

- A fact reaches a player before a person has read it.
- A locked or unpublished page's text can be read from the app or the network.
- A page or reward earned by repeating one question, by tapping, or by paying: only different questions answered right
  count, and the reward items are never sold.
- Anything that nags or guilts ("your notebook misses you"), a timer, or something that can be missed forever.
- A panel that scrolls the page on a phone held sideways.

## Constraints

- The standing rules in CLAUDE.md: rewards only through `security definer` functions; every database change a
  migration; nothing reported as working unless it ran; phones sideways (740 × 360, 640 × 300 and 844 × 390 fit with no
  page scrolling, and pass axe).
- Seven locales for every new interface word, item name and achievement (en ms es fr ar ja zh).
- The test database is production: tests make test accounts and clean up.
- Never import `content/` files into the app (as with the expedition clues).

## Approaches considered

1. **Pages as content files; the server decides everything (owner chose this).** `content/lore/*.json` holds the
   pages in English and Malay with their sources, checked by tests; a command turns them into a migration. The server
   records finds, counts learning from the existing answer history, gives each reward once, and only ever sends the
   text of pages that are open and published. Review in `/admin`, next to the clue review. The most work, but every
   piece follows a pattern the game already has (expedition clues, treasure chests, museum exhibits).
2. **Text in the app's language files, progress on the server.** Cheaper, but every page, locked or unreviewed, ships
   inside the app, and publishing a reviewed page needs a release. It breaks "reviewed first".
3. **Books as an expedition.** Expeditions are timed events built around digging; books are permanent and open by
   learning. Dropped.

## Design

### The books

| Book | Place | Counts right answers in |
|---|---|---|
| Greenhaven's notebook | `greenhaven` | any subject |
| Science Island's | `science_island` | the island's `islands.subject_ids` (science, biology, chemistry, physics, environmental science) |
| Mathematics Mountains' | `mathematics_mountains` | its `subject_ids` (mathematics, additional mathematics, calculus, statistics) |
| Technology City's | `technology_city` | its `subject_ids` (programming, computer science, AI, cybersecurity) |
| Language Kingdom's | `language_kingdom` | its `subject_ids` (English, Malay, academic English) |

Each book is the notebook of one islander (a fisher, a field scientist, a surveyor, an inventor, a storyteller; the
builder names them), written in the first person, warm, and readable by a 9-year-old: about 60 to 90 words a page, with
one or two true facts about the subject woven in. Malaysian settings and names where they fit. The five pages of a book
tell one small story from start to end.

### Finding a book

A reading stand with an open book sits on a walkable tile beside a landmark on each place (a map prop, like the
treasure chests). Walking up shows **Read**; tapping it records the find on the server and opens the book at page 1.
The server knows each stand's place and tile (from the content file, kept in step with the maps by a unit test) and
refuses a find anywhere else. Like `open_chest`, it can't see where the player stands: a script could "find" every book
from anywhere, but that only gives five first pages; everything else still needs learning.

### Opening pages

- Page 1: when the book is found.
- Pages 2, 3, 4, 5: at **5, 15, 30 and 50 different questions answered right** in the book's subjects, counted from
  `question_attempts` (battle, boss and team-fight answers) across the player's whole history. A question answered
  right twice counts once. Lessons and duels are recorded elsewhere and don't count.
- Pages open only after the book is found. A player who has already learned a lot finds the book and gets every page
  their learning has earned, and both rewards, at once.
- The count never goes down, and nothing expires.

### Rewards

- **Page 3 → a pet accessory** themed to that island (a hat or a neck item: 5 new items, drawn on every pet species and
  stage by `buildPet`). Reward-only (`shop_items.reward_only`): the shop refuses to sell it and `/admin` can't give it.
- **Page 5 → a decoration** of that island for My island (5 new items in `content/island-items.json`, in the Knowledge
  Museum category, each with a model in `islandProps.ts`), earned like the museum's achievement exhibits.
- **Lore Keeper**, a new achievement: finish all five books. ("Bookworm" is taken: it is the 20-lessons achievement.)
- Rewards follow the milestones, not the review: an unpublished page still gives its reward when its milestone is
  reached. Each reward is given once, by the server.
- No XP or gold: the learning already paid; the keepsakes are the reward.

### Review

- `npm run gen:lore` writes the pages into a new migration with the status `in_review`; a page whose text or sources
  change goes back to review.
- `/admin` → **Lore pages** lists every page (both languages, the sources) with **Publish**, beside Expedition clues.
- An open page that isn't published shows "This page is still being written" in place of its text. A book's title and
  writer are reviewed with its page 1 (they show once page 1 is published).
- `/admin` can also send a published page back to review, to pull a wrong fact.

### What players see

- **Journal → Lore** (a fourth tab after Quests, Missions and Achievements): the five books with "n of 5 pages". An
  unfound book shows only where it is ("Somewhere on Science Island"). A found book opens a reader, one page at a time
  (the `Paged` pattern: no scrolling on phones). A locked page shows how far along the player is ("Answer 30 different
  science questions right to read on — 12 so far"); page 3 and page 5 show the reward they give.
- **A toast** when a page opens ("A new page in Aina's notebook"), and when the pet accessory or the decoration is
  earned, after a battle or boss fight ends.
- The world's reading stand opens the same reader.

### Server

New tables reached only through `security definer` functions: the books (place, tile, subjects), the pages (text in
English and Malay, sources, status), and each player's finds and rewards given. Functions for: the player's lore
(`my_lore`: books, found or not, each page's state, progress, and text only for open and published pages, in the
player's language), finding a book, and the admin's list and publish. Rewards are given inside those functions when a
milestone has been reached, idempotently. `achievement_progress` gains Lore Keeper and one achievement per finished
book, which the keepsakes use to unlock, as museum exhibits already do.

## Done when

- **Content tests:** 5 books × 5 pages, every page in English and Malay within the length, every fact with a source,
  every stand on a walkable, reachable tile beside its landmark and in step with the server's list, the app never
  imports `content/lore`, every reward item has a model and a name in the 7 locales.
- **Server tests:** a find needs the right place and tile; pages open at 5, 15, 30 and 50 different right answers in the
  book's subjects (Greenhaven: any), past answers count, a repeated question counts once; locked and unpublished text is
  never sent; each reward is given once, only after the find and the milestone, and can't be bought or given in
  `/admin`; Lore Keeper; only admins read and publish pages. Milestones, rewards and publishing are checked in a SQL
  check that rolls everything back, because the tests run on the live database.
- **A browser test:** find a book, read page 1, see a locked page's progress; the book reader and the Lore tab fit
  740 × 360, 640 × 300 and 844 × 390 with no page scrolling and pass axe; the owner's `/admin` lists the pages for
  review. (It doesn't reach milestones or publish: that would change live data.)
- Every existing suite passes.

## Calls I made (the owner can overrule)

1. One book per place (five), five pages each.
2. Milestones at 5, 15, 30 and 50 **different** questions right, from the whole answer history (battles, bosses, team
   fights; not lessons or duels); Greenhaven counts any subject.
3. Pages open only after the book is found; past learning opens them at once.
4. Rewards are given at their milestones even before the page text is published.
5. The decorations join the Knowledge Museum category.
6. A Lore Keeper achievement for finishing all five books.
7. No XP or gold from books.
8. Pages in English and Malay; the other languages show the English.
9. The Lore tab shows unfound books with only their island, as a hint to explore.
10. A toast when a page or reward arrives, checked after a battle or boss fight ends.
11. A script could record finds without walking there (like chests): accepted, since finding only gives first pages.

## Left to the builder

- The five notebook writers, their stories, the facts and their sources (the owner reviews all of it in `/admin`).
- The stand's model and the exact tile on each map; the five accessories' and five decorations' designs and names.
- Table shapes, function names, and how the toast learns that a page opened.
- The exact wording in each locale.
