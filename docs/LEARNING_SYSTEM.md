# How Eduventure tracks learning

Written for the owner, teachers and parents. It explains what the game records about a player's learning, how it
turns that into levels and suggestions, and who can see what. Every rule here is in the code today; the decision
numbers point to [decisions.md](decisions.md).

## What is recorded

For each topic a player has met (Fractions, Photosynthesis, Python basics…), the server keeps one row:
- **tries** and **right answers**, counted from battle and boss answers, and from duel answers (see below);
- **an estimate of how well the topic is known:** (right + 1) ÷ (tries + 2). One lucky answer can't push it high. For
  example, 4 right out of 5 gives 5 ÷ 7 = 71%;
- **a memory timer:** how long the topic has been remembered (`strength_days`) and when it is next due for revision.

Lessons in the Code Academy and the Language Hall don't change these rows: they teach, and battles check.

## The six levels

Worked out from that row, in this order (`src/features/learning/mastery.ts`, decision #61):

| Level | When |
|---|---|
| Not started | No tries yet |
| Exploring | 1 or 2 tries |
| Learning | 3 tries or more, and the estimate is under 60% |
| Mastered | 85% or more, 6 tries or more, and remembered for 7 days or more |
| Confident | 75% or more, and remembered for 3 days or more |
| Improving | Every other case: 60% or more, but not yet Confident |

A level needs several tries and time: no single right answer reaches Confident.

## The memory timer

Each topic's timer follows spaced revision (decision #29):
- a right answer when the topic is due (or the first time) doubles how long it is remembered, up to 60 days;
- a right answer before it is due changes nothing, so cramming doesn't stretch the timer;
- a wrong answer resets it to one day, and the topic is due again a few minutes later, once the player has read why
  the answer was wrong.

Due topics come back in the world as **Returning monsters** (up to three per island), and winning one pays a small
bonus. An overdue topic never loses anything.

## Which questions come up

When a battle starts, the server picks a question at random, but some are more likely than others:
- **Weaker topics** come up more often.
- **The difficulty target** (decision #33): each player has a skill rating per subject, and each question has its own
  rating. Questions are picked near a target chance of a right answer: about 77% in normal battles, 87% in Returning
  battles and 62% against bosses. Under-13s get slightly easier questions outside bosses.
- **A teacher's class quest** on a topic makes it 4 times as likely.
- **The player's focus topic** (below) also makes it 4 times as likely. When both apply, the larger counts (4 times),
  not the two multiplied.

## The suggestion ("Next for you")

Home, the phone lobby, My learning, the end of a battle and the end of a lesson show one suggested topic, with its
reason. The first rule that matches wins (`src/features/learning/next.ts`, decision #89):
1. **Due for revision:** the topic most overdue, with how many days since it was last practised.
2. **Weakest topic:** the topic at Learning level with the lowest estimate, with how many right out of how many.
3. **Next in a path:** in a subject's Knowledge Tree, the first topic not yet started (or only explored) whose
   topic before it is Improving or better.
4. **Something new:** first a path's opening topic whose earlier paths have been started, then any topic not yet
   tried.

Only topics with a published question at the player's level and in their subjects are ever suggested. Subjects are
looked at most-practised first. Subjects without a tree (History, Malay) still get suggestions from rules 1, 2 and 4.
When nothing matches, the card says so ("Nothing to suggest right now"); it never invents a suggestion, and if
the topics can't be loaded it shows nothing rather than a wrong message. A topic due the same day reads "practised
today".

## The focus topic

- **Go there** (Home, My learning, the end of a lesson) sets the suggested topic as the player's focus and sails to
  its island.
- **Focus on this** (the end of a battle, and any topic's sheet in the Knowledge Tree) sets the focus without
  travelling. A topic picked in the tree is recorded as "chosen".

While a focus is active, the card shows it ("Focus: Fractions, on Mathematics Mountains"), and its questions come up
4 times as often. The focus ends at whichever comes first:
- the end of the player's own day, in their time zone;
- 5 answers on that topic since it was set;
- a change of level or subjects that means the topic is no longer open to the player.

A player can change the focus at most 20 times a day. A focus never pays anything and never locks anything; it only
changes which questions come up (decision #90).

## Duels count as practice

An answer in a friend duel or the arena updates the topic's row and memory timer, like a battle answer (decision #91):
- **once per question per player per day**, so the same question repeated in duels counts once;
- only when the player actually answers; a round the other player wins first adds nothing;
- **no rewards from it:** no XP, gold, arena rating, missions, streak days or pet growth.

## The Knowledge Tree

My learning's Skill tree shows each subject's paths in the usual school order, and which paths usually come first
("After Numbers"). The suggested topic is marked **Next**. Topics whose topic before isn't Improving yet look dimmed
("Best after Decimals reaches Improving"), but every topic can be opened. Its sheet shows:
- its level and right answers;
- when it is due for revision, or that Returning monsters will bring it back;
- up to 3 learning objectives from its questions;
- the player's class quests on it;
- **Focus on this**, or "Not at your level yet" when it has no question at the player's level.

## After a battle and a lesson

- **The end of a battle** (win or lose) shows how many answers were right, up to 3 topics practised with their level
  (and "↑" when the level went up), one topic to revise if an answer was wrong, and the suggestion.
- **The end of a lesson** shows how many steps were right first time, and the suggestion.

## What parents see

Only a parent the child has linked and the parent has approved can see the child's report. It shows:
- the week: days played, minutes, questions and right answers, lessons, the streak;
- strong topics and topics to practise, and estimated TP levels per topic;
- **mastery by subject:** how many topics are at each of the six levels;
- **the child's next topic,** worked out with the same rules as the child's own card.

The child is told: My learning says "Your parent can see your levels and what's next" while a parent is linked.

## What teachers see

Only the class's teacher sees the class report. A child under 13 can join a class only after a parent approves.
- **Students:** days played this week, right answers, and progress on class quests.
- **Mastery:** for one subject at a time, a grid of students and the topics any of them has tried. Each cell shows the
  level as a word and a colour.
- **Download CSV:** the same grid as a spreadsheet file (level names, then the week's questions and right answers),
  named after the class and the date. It lists only the names the teacher already sees. Inside the Android app the
  page says to open it in a web browser instead, because the app can't save the file.

## How the suggestion is measured

`/admin` (owner only) shows, per Malaysia day, how many real players set a focus, and how many sent to their weakest
topic answered it again 1 to 7 days later. Test accounts are left out.

## Where it lives

- Levels and paths: `src/features/learning/mastery.ts`, `skillTree.ts`
- The suggestion: `src/features/learning/next.ts`
- Focus and topics open to a player: `supabase/migrations/20261205120000_learning_focus.sql`
- Duel practice: `supabase/migrations/20261205120200_duel_practice.sql`
- The memory timer and question choice: `next_review()` and `pick_question()` in `supabase/migrations/`
