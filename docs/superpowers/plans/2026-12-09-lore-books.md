# Explorer's Notebooks (Lore Books) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Five explorer's notebooks, one per place, found at reading stands; pages open with learning on that island's
subject; page 3 gives a pet accessory and page 5 a museum keepsake; every page reviewed in `/admin` before players read it.

**Architecture:** Pages live in `content/lore/*.json` and reach the database through `npm run gen:lore` (like the
expedition clues). The server owns everything: finds, counting different right answers from `question_attempts`,
opening pages, giving rewards once, and sending text only for open, published pages. Each finished book is an
achievement, so its keepsake unlocks through the existing museum-exhibit path. The world gets a `lore_stand` map prop and
a `lore` prompt like the treasure chests; the Journal gets a Lore tab.

**Tech Stack:** React 19, TypeScript 7 (`npx tsc -b`), Tailwind 4 (`short:`), TanStack Query v5, zustand, i18next (7
locales), R3F, Supabase (Postgres functions, `security definer`), vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-09-lore-books-design.md`

## Global Constraints

- Rewards and progress change only in `security definer` functions with `set search_path = ''`; new tables have RLS on
  and no grants; `anon` executes nothing; functions taking a `p_user` uuid are not executable by `authenticated`.
- Every database change is a migration in `supabase/migrations/`; never edit an applied one. Push with
  `npx supabase db push --remote --yes`.
- Every new interface word, item name and achievement in all 7 locales (en ms es fr ar ja zh). Page text is English and
  Malay only; other languages get the English.
- Phones held sideways: 740 × 360, 640 × 300 and 844 × 390 with no page scrolling; no serious axe problems.
- The app never imports `content/` files.
- Milestones: page 1 when found; pages 2–5 at **5, 15, 30, 50 different questions answered right** in the book's
  subjects (`islands.subject_ids`; Greenhaven: any subject), from `question_attempts` (whole history). Page 3 gives the
  pet accessory, page 5 the keepsake. No XP or gold.
- Tests run on the live project: server tests make test accounts and clean up; anything that publishes pages or fakes
  answers runs inside the rolled-back SQL check.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

### Fixed names (every task uses these)

| Book id (= place) | Achievement | Pet accessory (slot) | Keepsake (island item) | Subject word key |
|---|---|---|---|---|
| `greenhaven` | `notebook_greenhaven` | `pet_charm_greenhaven` (`pet_hat`) | `keepsake_greenhaven` | — (any subject) |
| `science_island` | `notebook_science` | `pet_charm_science` (`pet_neck`) | `keepsake_science` | `lore.subject.science_island` |
| `mathematics_mountains` | `notebook_maths` | `pet_charm_maths` (`pet_neck`) | `keepsake_maths` | `lore.subject.mathematics_mountains` |
| `technology_city` | `notebook_tech` | `pet_charm_tech` (`pet_hat`) | `keepsake_tech` | `lore.subject.technology_city` |
| `language_kingdom` | `notebook_language` | `pet_charm_language` (`pet_hat`) | `keepsake_language` | `lore.subject.language_kingdom` |

Plus the achievement `lore_keeper` (all five books finished, goal 5). Book achievements: category `learning`, goal 5
(pages); `lore_keeper`: category `collection`. Sorts 27–32, after `better_together` (26).

## Review Focus

1. **A player with a long history finds a book**: up to five pages, the pet accessory and the book achievement arrive in
   one call. Expected: one toast that says so, not a queue that covers the screen for half a minute. (Task 4 test.)
2. **A player whose language is Arabic, Japanese, etc.** gets the English page in an RTL or CJK layout. Expected: the
   English reads left-to-right and nothing is missing. (Task 4 test.)
3. **A page published, then sent back to review** (a wrong fact pulled). Expected: the reader shows "still being
   written" again on the next load, never the cached text. (Task 1 SQL check + Task 4 test.)
4. **The longest Malay page on a 640 × 300 phone.** Expected: the reader shows the whole page with no scrolling. (Task 2
   length limit + Task 7 fit check against the real longest page.)
5. **The same reward reached twice** (the world watcher and the Journal ask at once, or a page reported again).
   Expected: the pet accessory is owned once and each page is reported new once. (Task 1 SQL check + Task 2 server test.)

---

### Task 1: The lore server

**Files:**
- Create: `supabase/migrations/20261209100000_lore.sql`, `tests/sql/lore-ok.sql`
- Modify: `src/features/shop/catalogue.ts`, `src/features/journal/achievements.ts`, the 7 locale files
  (`items.pet_charm_*`, `achievements.notebook_*` and `achievements.lore_keeper` `{name, how}`)
- Test: `tests/sql/lore-ok.sql`; existing `src/features/shop/*.test.ts` and `src/features/journal/journal.test.tsx`

**Interfaces:**
- Produces (tables, all closed to players): `lore_books(id text pk, place text unique, x int, y int, landmark_kind text,
  landmark text, writer_en, writer_ms, title_en, title_ms text, pet_item text references shop_items, keepsake text,
  achievement text references achievements, sort int)`, `lore_pages(book, page 1..5, title_en, title_ms, text_en,
  text_ms (1..600 chars), facts jsonb, licence, status 'review'|'published', reviewed_by, reviewed_at, pk(book,page))`,
  `lore_finds(user_id, book, found_at)`, `lore_opened(user_id, book, page, opened_at)`.
- Produces (internal, no grants): `lore_count(p_user uuid, p_book text) returns int`,
  `lore_pages_open(p_user uuid, p_book text) returns int` (0 when not found, else how many of 0/5/15/30/50 the count
  reaches), `lore_settle(p_user uuid) returns text[]` (records newly opened pages, gives pet accessories, returns
  `'book:page'` keys), `lore_upsert_book(p_id, p_place, p_x, p_y, p_landmark_kind, p_landmark, p_writer_en,
  p_writer_ms, p_title_en, p_title_ms, p_pet_item, p_keepsake, p_achievement, p_sort)`,
  `lore_upsert_page(p_book, p_page, p_title_en, p_title_ms, p_text_en, p_text_ms, p_facts jsonb, p_licence)`.
- Produces (authenticated): `my_lore(p_lang text default 'en') returns jsonb`,
  `find_lore_book(p_place text, p_x int, p_y int, p_lang text default 'en') returns jsonb` (same shape),
  `admin_lore_pages() returns jsonb` (admin or educator), `admin_set_lore_page(p_book text, p_page int, p_status text)`
  (admin; `'published'` or `'review'`).
- `my_lore` shape (Task 4 types it):
  `{ books: [{ id, place, found: false } | { id, place, found: true, count, title?, writer?, pet_item, keepsake,
  pages: [{ page, open, published, need, reward: 'pet'|'keepsake'|null, new, title?, text?, facts? }] }] }` — `title`,
  `writer` only when page 1 is published; a page's `title`, `text`, `facts` only when it is open **and** published; the
  `_ms` fields when `p_lang = 'ms'`, else `_en`; `need` is 0, 5, 15, 30, 50; `new` true only for pages this call opened.

- [ ] **Step 1: Write `tests/sql/lore-ok.sql`** (the `coop-ok.sql` pattern: a `do` block that always raises
  `lore-ok: ok=% fails=% (rolled back)`; the three newest test accounts made visible adults; claims set with
  `set_config('request.jwt.claims', …)`). It upserts the `greenhaven` and `science_island` books and their 5 pages
  through `lore_upsert_book`/`lore_upsert_page` (rolled back), inserts `question_attempts` rows directly
  (`xp_awarded = 0, gold_awarded = 0`, question ids taken from `public.questions` by subject; fail loudly if fewer than
  50 science questions exist), and checks:
  - the four tables are closed to players; the internal helpers aren't executable by `authenticated`;
  - an unfound book has no `title`, `writer`, `count` or `pages`;
  - `find_lore_book` at another tile raises `No book here`; at the stand: found, page 1 open and `new`, page 2 `need` 5;
  - 4 different science questions right plus one of them twice more, a wrong answer and 3 maths answers: page 2 still
    locked (count 4); a fifth different one opens page 2; Greenhaven's count includes the maths answers;
  - at 15: page 3 open, `pet_charm_science` owned exactly once after two `my_lore` calls, and page 3 `new` only in the
    first; at 50: `achievement_progress` gives `notebook_science` 5; `lore_keeper` counts finished books;
  - no page has `text` while in review; as an admin (a user from `user_roles` with role `admin`),
    `admin_set_lore_page('science_island', 1, 'published')` → the player's `my_lore('ms')` has page 1's `text_ms`
    and the book's Malay title; set back to `'review'` → no text again;
  - `lore_upsert_page` with changed text sends a published page back to review; unchanged keeps it published;
  - `buy_item('pet_charm_science')` raises `This item is a reward`; a player calling `admin_set_lore_page` is refused.
- [ ] **Step 2: Run it** — `npx supabase db query --remote --yes -f tests/sql/lore-ok.sql`. Expected: an error that
  `lore_upsert_book` does not exist (the migration isn't there yet).
- [ ] **Step 3: Write `20261209100000_lore.sql`**: the tables; the functions above; the 5 `shop_items` rows (slots from
  the fixed-names table, rarity `rare`, price 1, `reward_only = true`, sorts after the existing items); the 6
  `achievements` rows; `achievement_progress` re-created from its latest version (in `20261208100200_coop.sql`) plus
  `notebook_*` = `lore_pages_open(p_user, book)` and `lore_keeper` = books with 5 pages open. `lore_upsert_page` sends a
  page back to review when its title, text, facts or licence change; `lore_upsert_book` does the same to page 1 when the
  title or writer change. `lore_count` counts `distinct question_id` where `correct`, joined to `questions.subject_id`
  in the island's `subject_ids` (no filter for `greenhaven`). `admin_set_lore_page` writes `audit_logs`
  (`lore.page_published` / `lore.page_review`).
- [ ] **Step 4: Push and re-run** — `npx supabase db push --remote --yes`, then the SQL check. Expected:
  `lore-ok: ok=t fails={}`.
- [ ] **Step 5: App lists and names.** Add the 5 items to `catalogue.ts` (`reward: true`, like `explorer_hat`), the 6
  achievements to `achievements.ts`, and their names in the 7 locales. Run
  `npx vitest run src/features/shop src/features/journal` — Expected: PASS (the catalogue and achievement tests read the
  migrations). Then `tests/sql/security-ok.sql` → `problems: 0`.
- [ ] **Step 6: Commit** — `feat(lore): notebooks on the server: finds, pages by learning, rewards, review`

### Task 2: The notebooks' content

**Files:**
- Create: `content/lore/greenhaven.json`, `science_island.json`, `mathematics_mountains.json`, `technology_city.json`,
  `language_kingdom.json`; `scripts/gen-lore.mjs`; `src/features/lore/content.test.ts`; `tests/rls/lore.test.ts`;
  the generated `supabase/migrations/<stamp>_lore_content.sql`
- Modify: `package.json` (`"gen:lore": "node scripts/gen-lore.mjs"`), `CLAUDE.md` (a `gen:lore` line beside
  `gen:expedition`)

**Interfaces:**
- Consumes: `lore_upsert_book`, `lore_upsert_page` (Task 1).
- Produces: the content format, read by Task 3's map test:
  `{ book, place, stand: {x, y}, landmark: {kind: 'prop'|'npc', id}, writer: {en, ms}, title: {en, ms},
  pet_item, keepsake, achievement, licence, pages: [{ page, title: {en, ms}, text: {en, ms},
  facts: [{ fact, source }] }] }`.

- [ ] **Step 1: Write `content.test.ts`**: five files, one per place, `book === place`; `pet_item`, `keepsake`,
  `achievement` match the fixed-names table; exactly 5 pages numbered 1–5; every title ≤ 60 and every text ≤ 600
  characters in both languages, none empty; 1 or 2 facts a page, each with a `source`; a licence; no file under `src/`
  imports `content/lore` (the `clues.test.ts` `appFiles` check). Run `npx vitest run src/features/lore` — Expected: FAIL
  (no files).
- [ ] **Step 2: Write the five notebooks.** Each is one islander's first-person journal (a fisher at Greenhaven, a field
  scientist, a surveyor, an inventor, a storyteller; names of my choosing, Malaysian where it fits) telling one small
  story over five pages, readable by a 9-year-old, 60–90 words a page, with one or two true facts about the subject per
  page (Greenhaven: kampung life, the sea and the monsoon). Every fact gets a checkable source (an encyclopaedia,
  museum, university or government page, named precisely). Licence `CC BY 4.0` (original text). Pick each stand tile
  beside a landmark the map already has (Task 3 checks it). Run the test — Expected: PASS.
- [ ] **Step 3: Write `gen-lore.mjs`** (the `gen-expedition.mjs` pattern: validate, then a new migration one second
  after the latest) emitting `select public.lore_upsert_book(…)` per book and `select public.lore_upsert_page(…)` per
  page. Run `npm run gen:lore`, push. Expected: `5 book(s) -> <stamp>_lore_content.sql`, and the push applies it.
- [ ] **Step 4: Write `tests/rls/lore.test.ts`** (one guest player; the admin from `.env.test.local` only to confirm
  admin-only calls): five unfound books; `find_lore_book` at a wrong tile → `No book here`, at the Greenhaven stand from
  the content file → found, page 1 open and `new`, pages 2–5 locked with `need` 5/15/30/50; a following `my_lore`
  reports page 1 not new; two `my_lore` calls at once report nothing new and return the same pages; no page carries
  `text` unless `open && published`; `admin_lore_pages` and `admin_set_lore_page` refused for the player;
  `buy_item('pet_charm_greenhaven')` → `This item is a reward`. Run
  `npx vitest run --config vitest.rls.config.ts tests/rls/lore.test.ts` — Expected: PASS.
- [ ] **Step 5: Commit** — `feat(lore): the five explorer's notebooks and gen:lore`

### Task 3: Stands in the world

**Files:**
- Modify: `src/game/map.ts` (`PropKind` gains `'lore_stand'`), the 5 maps in `src/game/maps/` (a legend letter unused in
  that map: `{ tile: <the island's ground>, prop: 'lore_stand', blocks: true }`, placed at the content file's stand
  tile), `src/game/store.ts` (Prompt `{ kind: 'lore'; x: number; y: number }`; state `lore: { x: number; y: number } |
  null`, default null, in `worldPaused`), `src/game/sim.ts` (`lore` prompt after the chest), `src/world3d/World3D.tsx`
  (interact → `useGame.setState({ lore: { x, y } })`; `promptKey`; `covered` gains `s.lore`),
  `src/features/world/TouchControls.tsx` (label `lore.read`, icon `BookOpen`), every busy check that gained `s.coop` in
  Phase 6 (`grep -rln "s.coop" src`: backButton with BackState `'lore'`, DigButton, PartyPanel, CoachTips,
  TouchControls, OtherPlayers)
- Create: `src/world3d/LoreStands.tsx` (mounted in World3D beside `TreasureChests`: a wooden lectern with an open book,
  a soft glow until the player has found it), `src/game/lore.test.ts`

**Interfaces:**
- Consumes: the content format (Task 2).
- Produces: `useGame` state `lore: { x: number; y: number } | null`, the `lore` prompt, and `'lore'` in `BackState`.

- [ ] **Step 1: Write `src/game/lore.test.ts`**: for each content file, the map's prop at `stand` is a `lore_stand`
  and is that map's only one; a walkable neighbour of the stand is reachable from the arrival (`reach.testutil`); the
  landmark exists once and is within 2 tiles; the sim offers `{ kind: 'lore', x, y }` when the hero stands beside it.
  Add a backButton test: an open `lore` panel is closed by Back. Run `npx vitest run src/game src/app` — Expected: FAIL.
- [ ] **Step 2: Implement** the files above. If a chosen stand tile doesn't fit a map, move it and update the content
  file, then re-run `npm run gen:lore` and push (book rows only; pages keep their status).
- [ ] **Step 3: Run** `npx vitest run src/game src/app src/world3d src/features/world` and `npx tsc -b` — Expected: PASS.
- [ ] **Step 4: Commit** — `feat(lore): reading stands on every island`

### Task 4: Reading the notebooks

**Files:**
- Create: `src/features/lore/loreApi.ts`, `LoreReader.tsx`, `LoreTab.tsx`, `LoreStandPanel.tsx`, `LoreToast.tsx`,
  `lore.test.tsx`
- Modify: `src/features/journal/JournalPage.tsx` (`TABS` gains `'lore'`), `src/features/world/WorldPage.tsx` (mount
  `LoreStandPanel` after `ChestOpener`; mount `LoreToast` and a watcher using `useLore(uid, celebrateLore)`),
  `src/features/battle/BattlePanel.tsx` (`refreshAll` list gains `'lore'`), the 7 locales (`journal.lore` and a `lore`
  block: `read`, `somewhere`, `pagesOf`, `page`, `prev`, `next`, `writing`, `lockedAny`, `lockedSubject`,
  `subject.<book>` for the four subject books, `rewardPet`, `rewardKeepsake`, `sources`, `newPages`, `newPet`,
  `newKeepsake`, `errors.notHere`, `errors.generic`)

**Interfaces:**
- Consumes: `my_lore`, `find_lore_book` (Task 1); `useGame.lore` (Task 3).
- Produces: `type LoreState`, `type LoreBook`, `type LorePage` (the Task 1 shape); `loreKey(uid) = ['lore', uid]`;
  `useLore(uid: string | undefined, onNew?: (news: LoreNews) => void)` where `LoreNews = { pages: number; book: string;
  pet: string | null; keepsake: string | null }`; `findLoreBook(place: PlaceId, x: number, y: number): Promise<LoreState>`;
  `celebrateLore(news: LoreNews)`. Both calls send `p_lang: 'ms'` when the app's language is Malay, else `'en'`; the
  query key includes the language so switching refetches. A new page 3 means the book's `pet_item` was just given; a
  new page 5 means its `keepsake` was just earned.

- [ ] **Step 1: Write `lore.test.tsx`** (mock `supabase.rpc` as `coop.test.tsx` does):
  - the Lore tab lists five books: found ones with "1 of 5 pages", unfound with "Somewhere on Science Island";
  - the reader shows a published page's title, text and sources; an open unpublished page shows "This page is still
    being written."; a locked page shows "Answer 15 different science questions right to read on (12 so far)" and page
    3 names its pet accessory; Greenhaven's locked page uses the any-subject wording;
  - the reader moves page by page with Previous and Next, and fits one page at a time;
  - with the language set to Arabic, a page's English text has `dir="auto"` and the reader still shows it;
  - after the server sends a page back to review, the next load shows "still being written" (no cached text);
  - the stand panel calls `find_lore_book` with the place and tile and opens the book; an error shows
    `lore.errors.notHere`;
  - one `my_lore` result with three new pages and a pet accessory makes **one** toast ("3 new pages in …" and the pet
    line), not four.
  Run `npx vitest run src/features/lore` — Expected: FAIL.
- [ ] **Step 2: Implement** the files and changes above. The reader is a `role="dialog"` panel in the world and a pane in
  the Journal, laid out like the other sideways-phone panels (no page scrolling at 640 × 300). The toast follows
  `AchievementToast`'s look and timing.
- [ ] **Step 3: Run** `npx vitest run src/features/lore src/features/journal src/features/world src/features/battle` and
  `npx tsc -b` — Expected: PASS.
- [ ] **Step 4: Commit** — `feat(lore): the Lore tab, the reader and new-page toasts`

### Task 5: The rewards' looks

**Files:**
- Modify: `src/world3d/pet/buildPet.ts` (`HATS` gains `pet_charm_greenhaven`, `pet_charm_tech`, `pet_charm_language`;
  `NECKS` gains `pet_charm_science`, `pet_charm_maths`), `content/island-items.json` (5 items `keepsake_*`, category
  `museum`, `cost: {}`, level 1, 1 × 1, `blocks: true`, `achievement: notebook_*`), `src/world3d/props/islandProps.ts`
  (a model each), the 7 locales (`island.item.keepsake_*`), the generated island-items migration
  (`npm run gen:island`)
- Test: `src/world3d/pet/pet.test.ts`, the existing island-item tests

**Interfaces:**
- Consumes: the items and achievements from Task 1.

- [ ] **Step 1: Write the failing tests**: in `pet.test.ts`, every `pet_charm_*` adds a mesh group on every species and
  stage (as the existing hat and collar cases do). Run `npx vitest run src/world3d/pet` — Expected: FAIL. (The island
  item tests already require a model and 7 names for every item in `island-items.json`.)
- [ ] **Step 2: Implement** the five charms (the islands' themes: a little fisher's hat, a magnifier pendant, abacus
  beads, an antenna band, a quill) and the five keepsakes (a model sampan, a rafflesia bloom, a stone abacus, a tiny
  radio tower, a word tree), the catalogue entries and names; run `npm run gen:island`, push.
- [ ] **Step 3: Run** `npx vitest run src/world3d src/features/island src/features/pet` — Expected: PASS.
- [ ] **Step 4: Commit** — `feat(lore): the pet charms and museum keepsakes`

### Task 6: Lore review in /admin

**Files:**
- Create: `src/features/admin/LoreReview.tsx`, `src/features/admin/LoreReview.test.tsx`
- Modify: `src/features/admin/AdminPage.tsx` (render `<LoreReview isAdmin={isAdmin} />` after `ExpeditionReview` for
  reviewers)

**Interfaces:**
- Consumes: `admin_lore_pages`, `admin_set_lore_page` (Task 1).

- [ ] **Step 1: Write `LoreReview.test.tsx`** (the `ExpeditionReview.test.tsx` pattern): a region "Lore pages" lists
  each book's pages with both languages, the facts and their sources, and the status; an admin's Publish calls
  `admin_set_lore_page(book, page, 'published')` and a published page offers "Back to review"; an educator sees no
  buttons. Run `npx vitest run src/features/admin/LoreReview.test.tsx` — Expected: FAIL.
- [ ] **Step 2: Implement** it (staff tool, English only, like the clue review).
- [ ] **Step 3: Run** `npx vitest run src/features/admin` — Expected: PASS.
- [ ] **Step 4: Commit** — `feat(lore): review notebook pages in /admin`

### Task 7: The browser test, docs and the full check

**Files:**
- Create: `tests/e2e/lore.spec.ts`
- Modify: `playwright.config.ts` (online `testMatch` gains `lore.spec.ts`); docs: `docs/decisions.md` (#96),
  `docs/TRACKER.md`, `docs/CHANGELOG.md`, `docs/IMPROVEMENT_ROADMAP.md` (Phase 7 built), `docs/PRODUCT_AUDIT.md` (W1),
  `docs/REWARD_ECONOMY.md` (notebook rewards: items only, no XP or gold), `docs/TECHNICAL_ARCHITECTURE.md`,
  `docs/TESTING_REPORT.md` (Phase 7, and the owner's review steps for the 25 pages)

- [ ] **Step 1: Write `lore.spec.ts`**: a new player enters Greenhaven, walks to the stand (`walkUntil` to the `lore`
  prompt), taps Read: the reader opens at page 1 (its text if published, else "still being written"); Next shows page
  2's progress line; the Journal's Lore tab shows Greenhaven "1 of 5 pages" and "Somewhere on Science Island". At 740 ×
  360, 640 × 300 and 844 × 390: `expectFits`, the reader fully in view, and axe (the `coop.spec.ts` `fitsSideways`
  helper). The owner's account opens `/admin` and sees the "Lore pages" region with 25 pages (no publishing).
- [ ] **Step 2: Run it** — `npx playwright test tests/e2e/lore.spec.ts --project=online`. Expected: `1 passed`. Fix the
  code, not the test, when it fails for a real reason.
- [ ] **Step 3: Write the docs.** Decision #96 (the spec's decisions and calls; the finds-from-anywhere limit). The
  owner's review steps: `/admin` → Lore pages, read each page and its sources, Publish (or leave in review).
- [ ] **Step 4: The full check:** `npx tsc -b`, `npx vitest run`, `npm run build`, `npm run build:pages`,
  `npm run check:pages`; every server test file and every online browser test file one at a time (the batch runner,
  with `lore` added to its online list), retrying rate-limited files; `npm run test:e2e:mp`; the offline and website
  tests; the SQL checks `lore-ok`, `security-ok` (`problems: 0`), `party-ok`, `coop-ok`, `events-ok`, `missions-ok`,
  `focus-ok`. Expected: all pass. Anything that fails is fixed or reported, not merged.
- [ ] **Step 5: Commit** — `test(lore): the browser test, phone fit, docs`
