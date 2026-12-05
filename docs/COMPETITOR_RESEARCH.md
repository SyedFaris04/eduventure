# Competitor research (Phase 0, 5 December 2026)

Written for the owner, to guide which features EDUVENTURE builds next. It adds to the full research report of 17 November,
[learning-game-engagement-features.md](research/learning-game-engagement-features.md), which carries the evidence and
sources for learning science, pets, social features and regulation. That report's sections are cited here as
"research item N".

**About the sources:**
- New checks were made on 5 December from official pages where possible.
- Company figures (Duolingo's, for example) are the companies' own claims, not independent studies.
- Where a point comes from press or fan coverage, it says so.

The aim is to take principles, not to copy any game's design.

---

## Duolingo

**Relevant features:**
- **Friend Streak:** a shared streak with up to five friends, who must follow each other and accept.
- **Friends Quests:** weekly team-up goals with one friend, with automatic pairing for learners who have no friends on
  the app.
- **Leagues:** weekly ranking groups of matched players.
- **Streak protection,** and goals kept separate from the streak.

**Why they work:**
- Duolingo reports that learners with a shared streak are 22% more likely to finish their daily lesson
  ([Duolingo](https://blog.duolingo.com/product-lessons-friend-streak/)). That's correlational and company-reported.
- Protecting the streak raised one-week return (research item 5).
- Leagues raised learning time, but only after Duolingo re-weighted XP towards real learning, because grinding had
  distorted them (research item 1).

**Problems seen:**
- In November 2025, users reported widespread Friends Quests bugs ([PiunikaWeb](https://piunikaweb.com/2025/11/05/duolingo-friend-quest-bugged/)).
- League cheating is a common complaint ([Android Authority](https://www.androidauthority.com/duolingo-changes-i-want-to-see-3671847/)).

**EDUVENTURE already has:**
- forgiving streaks with earned shields (decision #30);
- a weekly leaderboard limited to the arena;
- friends by code.

**What EDUVENTURE could do differently:**
- **A weekly "friend quest" that counts learning actions only:** right answers on new or due questions. It would pause
  rather than reset, and be capped at a few friends.
- **Weekly points that come only from learning,** not from activity or speed. The arena's 3 or 1 points come from duel
  results, which are already question-based.

**Risks and complexity:** medium. The EU names communication streaks as a pressure pattern, so the quest must be
weekly, with no streak to lose (research item 19).

---

## Prodigy Math and Prodigy English

**Relevant features:**
- **Prodigy Math:** turn-based battles won by answering maths questions, pets, a free teacher dashboard with
  assignments, and a paid membership.
- **Prodigy English:** a building game for grades 1–6. Reading and language questions earn energy to build the
  player's own world. It focuses on building and missions rather than battles, and players can't play together
  ([Prodigy](https://prodigygame.com/main-en/prodigy-english);
  [Common Sense Media](https://commonsensemedia.org/website-reviews/prodigy-english)).

**Why it works:**
- Questions are the action in the game, not a separate quiz.
- Free tools for teachers drive adoption in schools (research item 12).

**Problems seen:** a 2021 complaint to the FTC said membership gating and in-game prompts pressure children to pay
(research items 6 and 24).

**EDUVENTURE already has:**
- question battles;
- a pet that grows only from learning;
- My island built from harvested materials;
- teacher classes with topic quests;
- no payments at all.

**What EDUVENTURE could do differently:**
- Keep the island free of energy timers.
- Let learning quests (E3) unlock island changes the community can see. That's something Prodigy English's solo world
  can't do.

**Risks and complexity:** low, because the systems exist.

---

## Minecraft Education

**Relevant features:**
- **Classroom Mode:** a teacher's map of the world, a list of students, teleporting and chat, without being in the
  game ([Microsoft Learn](https://learn.microsoft.com/en-us/training/modules/craft-game-based-learning-classroom/unique-features-minecraft-education)).
- **Evidence of learning:** a camera, a portfolio, and a book and quill.
- **Lesson plans in Copilot Teach** (2026) ([Minecraft Education](https://education.minecraft.net/blog/design-personalized-lessons-with-copilot-teach)).

**Why it works:**
- Teachers see and steer play.
- Students leave evidence that can be assessed.
- Ready-made lessons cut preparation.

**EDUVENTURE already has:**
- class codes;
- topic and TP quests with due dates;
- a report per student;
- the Adventure Journal and Knowledge Museum, which are a kind of portfolio.

**What EDUVENTURE could do differently:**
- Give the teacher a mastery grid per class with a CSV export (P2), rather than a live map. A live map costs a lot and
  watching children's movement adds little to learning.
- Keep "zero-prep" quests: a topic and TP level picked from reviewed questions.

**Risks and complexity:** low to medium. The main care is privacy: only students whose parents approved sharing.

---

## Roblox (safety design)

**Relevant changes, 2024–2025:**
- **Under-13s:** they can't message people outside games, and chat inside games is strictly filtered.
- **Age checks for chat (from November 2025):** chat is locked until an age check, mostly by facial age estimation.
- **Age bands:** players are sorted into under 9, 9–12, 13–15, 16–17, 18–20 and 21+, and chat only with similar
  bands.
- **Trusted Connections:** lets people who know each other chat
  ([Roblox](https://corp.roblox.com/newsroom/2025/11/roblox-requires-age-checks-limits-minor-and-adult-chat)).

**Why:** lawsuits and public pressure over contact between adults and children.

**EDUVENTURE already has:**
- three age bands enforced in the database;
- phrases only for under-13s;
- friends only by a code shared in person (similar to Trusted Connections);
- parent approval for under-18s;
- chat that follows the lower of the two players' levels.

**What EDUVENTURE could do differently:**
- Keep the code-only friend model, which is stricter than Roblox's open discovery.
- Consider narrowing typed chat between 13–17s and adults: today, two friends who are both 13 or over get typed text.

**Risks and complexity:** low in code. Facial age estimation isn't recommended: it collects children's biometric data
for little gain at this scale.

---

## Fortnite (event design)

**Relevant features:**
- **One-time live events,** such as the 2018 Meteor and the Travis Scott concert. They changed the game world or
  story, and fans speculated about what came next ([GameSpot](https://www.gamespot.com/gallery/all-fortnite-live-events-so-far/2900-4115/)).
- **Epic's own guide** to designing events in Fortnite Creative advises
  ([Epic](https://dev.epicgames.com/documentation/en-us/fortnite/designing-a-successful-event-in-fortnite)):
  - make events about participation, not watching;
  - use votes and objectives that shift;
  - sync countdowns to each player's local time;
  - extend the event afterwards with community discussion.
- **Events need staff:** a former live-events lead describes them fading partly because of the resources they took
  ([Aftermath](https://aftermath.site/fortnite-donald-mustard-interview.md); press interview).

**Why it works:**
- Shared moments.
- The world changes for good.
- The community feels it owns the story.

**EDUVENTURE already has:** festivals with dates in the database and decorations.

**What EDUVENTURE could do differently:**
- Run events over **windows of days, never one moment.** Children can't choose when they play.
- Make the change permanent: "Restore the Forgotten Kingdom" (E3) changes the world for everyone in stages and keeps
  the restored place.
- Progress comes from learning, not from attendance.
- Show a recap scene for anyone who missed a stage.

**Risks and complexity:** each event costs content and 3D work, which is why the reusable framework (E1) must come
first.

---

## Wizard101 (an MMO for children)

**Relevant features:**
- Turn-based card battles that the designers iterated on more than anything else.
- Four-player dungeons with bosses.
- Drop-in co-op.
- A lot of reading in its dialogue
  ([Game Developer](https://gamedeveloper.com/game-platforms/interview-magic-for-everyone-with-i-wizard101-i-);
  [Common Sense Media](https://www.commonsensemedia.org/game-reviews/wizard-101)).

**Problems seen:** reviewers point to repetitive combat and paid areas of the world
([Massively OP](https://massivelyop.com/2021/03/24/choose-my-adventure-what-wizard101-taught-me-about-kiddie-mmos/)).

**What it shows for EDUVENTURE:**
- **Turn-based co-op fits question battles.** Each player answers their own question, at their own level, and the
  team's damage adds up (C2). Nobody waits on the fastest player.
- **Vary the battles:** boss phases, round-three challenges and Returning monsters already help.

**Risks and complexity:** co-op needs reliable reconnection and fair rewards per player. That's why the party (C1)
comes before the co-op boss (C2).

---

## Classroom quiz games: Kahoot, Blooket, Gimkit (from the 17 November report)

**Relevant features:** fast class quizzes, game modes, and in-game economies.

**Evidence:** time pressure and speed scoring cause stress and guessing (research item 2).

**EDUVENTURE already has:**
- accuracy-first battles;
- duels with a 20-second round, adults and children kept apart, and no gold.

**What EDUVENTURE could do differently:** keep speed out of everything except the optional arena.

---

## What this research changes in the plan

1. **Build learning-first features before social ones.** The products that grew safely tied rewards to real learning
   first (Duolingo's XP re-weighting, Khan's mastery). So L1–L3 come before events.
2. **Events last days, permanently change the world, and progress through learning.** That's the Fortnite lesson,
   adapted to children who can't choose when they play.
3. **Co-op before clans.** Wizard101's dungeons show that co-op works without open group chat. Clans need moderators.
4. **Safety stays at least as strict as Roblox's after its 2025 reforms.** Code-only friends already match Trusted
   Connections.
5. **Teacher value comes from reports and zero-prep quests,** not a live class map.

**Not checked:**
- current Prodigy Math membership terms;
- Toontown or Legends of Learning (the search found nothing usable);
- independent retention data for any children's MMO. None is published, as the 17 November report also found.
