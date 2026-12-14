# EDUVENTURE development tracker

Updated at the end of every development session (owner's standing instruction, 28 Nov 2026). Newest session first.
Planned work is never listed as implemented. Statuses use the audit's words: WORKING, PARTIALLY WORKING,
NOT IMPLEMENTED, BROKEN, NEEDS VERIFICATION.

## Session 13–14 Dec 2026: TikTok videos 41–50 (Malay, voice-over, one hero Aisyah)

**1. What:** the owner's sixth video brief ("EDUVENTURE AI Video Prompts 41–50": ten 9:16 videos, 30–60 s, real
footage only, no fake screens, testimonials or statistics, future features labelled), in Malay with a Malay
voice-over as asked, on branch `tiktok-series-6`. All in `marketing/eduventure-campaign/`; no game code changed.

**2. Made:**
- **Footage:** `source/recording/tt-v41-aisyah.capture.ts` follows one new test player, Aisyah, from the live
  website's "Main percuma" button and loading screen through sign-up and the creator to Tok Rowan, three battles
  and a level-up, the Greenhaven Guardian alone (four rounds), the four subject islands and her island. WORKING
  (first run 16.0 min passed, but the Guardian fight stalled the encoder and the creator's preview was off-screen;
  those two shots were filmed again with the machine idle and the creator zoomed to 70%, 16.3 min, passed). The
  recording now draws a pointer and logs every question answered on camera (`tt-v41-questions.json`).
- **Videos:** `source/compositions/TikTokSeries6.tsx` (`T41-World` … `T50-BrandFilm`), a quiz card and subject
  symbols in `source/components/TikTok6.tsx`, words in `TT6`, voice in `source/voiceover/tt6.json` and
  `assets/audio/vo/tt6/`. WORKING (rendered and measured).
- **Kept true to the brief:** no AI pictures or people (the drawn study desk stands in for a student); video 43
  uses the live website's real button; video 48 tags every stretch "in the game now" or planned, the planned part
  being the seven regions the game itself marks "Dibuka dalam Fasa N"; video 49's question is a real one
  (`lsec-sci-015`), shown as a labelled translation with the game's own answer and reason.
- **Docs:** `storyboards/tiktok-series-6.md`, `captions/tiktok-series-6.md` (days 81–99, AI labels), production
  report section 13.

**3. Tested and passed:** all ten rendered by `render-all.mjs`: 1080 × 1920, 30 fps, H.264/AAC, 30–60 s,
true peak ≤ −1.0 dBTP, loudness −16.8 to −19.0 LUFS, no black frames, no silence. Half-size previews checked twice
at every voice line and stills of the final files once more; the problems found were fixed and re-checked (the last,
two labels over battle options in video 48, re-rendered). Every voice line is 5.6 to 21.9 dB above the music under it
in the speech band. Campaign type-check, `npm run build` and `npm test` (176 files, 898 passed, 1 skipped, run idle) pass.

**4. Not done / found:** nobody has listened to it or checked the Malay as a native speaker. The questions on screen
are still "in review" (served because draft questions are on): approve `lsec-sci-015` in `/admin` before posting
video 49. Video 48's playing-together footage is series 5's Hana and Ravi. Test accounts "Aisyah" (two) stay.
`npm test` run during the render had three timeouts (BuildPanel, WorldSettings, MissionsPanel); all pass when the
machine is idle (see 3).

## Session 13 Dec 2026: TikTok videos 31–40 (Malay, voice-over, one hero Hana)

**1. What:** the owner's fifth video brief ("Video generation prompts 31–40": ten 9:16 videos, 30–45 s, real
footage only, one character design, an existing feature in place of any that isn't built), in Malay with a Malay
voice-over as asked, on branch `tiktok-series-5`. All in `marketing/eduventure-campaign/`; no game code changed.

**2. Made:**
- **Footage:** `source/recording/tt-v31-hana.capture.ts` follows one test player, Hana: six battles with real
  questions, her island built in order (pondok, lumber camp, 2 wood after 20 real minutes, the camp's upgrade,
  decorations, the Guardian trophy), clear → rain at one spot, adding her friend Ravi by code, the co-op Guardian, a
  friend duel (both screens), the Arena, her journal, the feedback form (not sent). WORKING (one run, 29.6 min,
  passed; one shot, `tt-v35-battle-3`, failed and isn't used). The duel helper moved into `source/recording/duel.ts`.
- **Videos:** `source/compositions/TikTokSeries5.tsx` (`T31-Choose` … `T40-NewEra`), effects in
  `source/components/TikTok5.tsx`, words in `TT5`, voice in `source/voiceover/tt5.json` and `assets/audio/vo/tt5/`,
  an original rain sound. WORKING (rendered and measured).
- **Kept true to the brief:** video 35's fourth round is a bonus science question (general knowledge isn't offered
  at Hana's level); friend codes are blurred; the camp's upgrade is shown by the game's own panel (6 → 8 wood an
  hour); the kampung house didn't fit on the island, so it isn't shown; the duel is a friend duel and the Arena's
  leaderboard is shown empty, as it is; video 39 says "open to everyone, free, still being built".
- **Render check added:** `render-all.mjs` now fails a video with 1 s or more of silence before its last 2 s. It
  caught videos 35 and 38, whose music started past or near the end of its 57.6 s track (38 had none); fixed and
  rendered again.
- **Docs:** `storyboards/tiktok-series-5.md`, `captions/tiktok-series-5.md` (days 61–79, AI labels), production
  report section 12.

**3. Tested and passed:** all ten rendered by `render-all.mjs`: 1080 × 1920, 30 fps, H.264/AAC, 33–45 s,
true peak ≤ −1.1 dBTP, loudness −16.7 to −19.5 LUFS, no black frames, no silence. Half-size previews checked twice at every voice line; the problems found
were fixed and re-checked. The music drops 10.5 dB under the voice; lines measure −4.8 to +9.7 dB (the lowest where the end card follows) against the gap after
them in the speech band. Campaign type-check, `npm run build` and `npm test` (176 files, 898 passed, 1 skipped) pass.

**4. Not done / found:** nobody has listened to it or checked the Malay as a native speaker. The five questions on
screen (`lsec-math-050`, `lsec-sci-004`, `lsec-lang-002`, `lsec-sci-018`, `lsec-sci-031`) are still "in review"
(served because draft questions are on): approve them in `/admin` before posting videos 35 and 37. The phone shot is
a phone-sized browser window, not a physical phone. Test accounts Hana and Ravi stay (guardian link removed). Video
27 (series 4) has no music in its last 5 s (other sound covers it); left as it is.

## Session 13 Dec 2026: TikTok videos 21–30 (Malay, voice-over, one hero)

**1. What:** the owner's fourth video brief ("Video prompts 21–30": ten 9:16 videos, 25–40 s, one character whose
look never changes, nothing invented), in Malay with a Malay voice-over as asked, on branch `tiktok-series-4`. All
in `marketing/eduventure-campaign/`; no game code changed.

**2. Made:**
- **Footage:** `source/recording/tt-v21-hero.capture.ts` follows one new test player, Sofea, from the loading screen,
  sign-up and creator to Tok Rowan's first quest, then an ordinary session (two battles, the boat to her island, the
  lumber camp's wood, her friend Danial waving), the camera pulling away, and the same hero on a computer and in a
  phone-sized window. WORKING (one run, 31.8 min, passed). Filming helpers moved out of older scripts into
  `guardian.ts`, `island.ts` and `touch.ts`.
- **Videos:** `source/compositions/TikTokSeries4.tsx` (`T21-Discover` … `T30-Official`), new effects in
  `source/components/TikTok4.tsx`, words in `TT4`, voice in `source/voiceover/tt4.json` and `assets/audio/vo/tt4/`.
  WORKING (rendered and measured).
- **Docs:** `storyboards/tiktok-series-4.md` (claims, footage honesty, timings), `captions/tiktok-series-4.md` (days
  41–59, AI labels), production report section 11.

**3. Tested and passed:** all ten rendered by `render-all.mjs`: 1080 × 1920, 30 fps, H.264/AAC, 30–40 s (video 22
30.02 s, video 30 40.00 s), true peak ≤ −0.8 dBTP, loudness −17.1 to −19.1 LUFS, no black frames. Half-size previews
checked at every voice line; the problems found were fixed and re-checked. Voice 3.0–12.6 dB above the gaps in the
speech band. Campaign type-check, `npm run build` and `npm test` pass.

**4. Not done / found:** nobody has listened to it or checked the Malay as a native speaker. Video 23's question
(`lsec-sci-015`) is still "in review" (served because draft questions are on); approving it in `/admin` before
posting is advised. The phone shots are a phone-sized browser window, not a physical phone. The name-tag tap bug from
the last session is still open. Test accounts Sofea and Danial stay (guardian link removed).

## Session 12–13 Dec 2026: TikTok videos 11–20 (Malay, voice-over)

**1. What:** the owner's third video brief (ten "professional gaming advertisement" videos, 25–40 s, real gameplay,
nothing invented), in Malay with a Malay voice-over as asked, on branch `tiktok-series-3`. All in
`marketing/eduventure-campaign/`; no game code changed.

**2. Made:**
- **Footage:** `source/recording/tt-v11-together.capture.ts` films four test players on four devices: a friend duel
  (both screens), the Arena page, the character creator, the four meeting in Greenhaven, a player card's hide and
  report options (nothing sent) and today's missions. WORKING (three runs; the last passed).
- **Videos:** `source/compositions/TikTokSeries3.tsx` (`T11-Quest` … `T20-Flagship`), new effects in
  `source/components/TikTok3.tsx` (light opening, morning tint, two screens side by side, the drawn study desk),
  words in `TT3` (`source/tiktok/copy.ts`). Voice: 55 Malay lines in `source/voiceover/tt3.json`, files in
  `assets/audio/vo/tt3/`. WORKING (rendered and measured).
- **Not shown because not built:** clans, a day–night cycle, an Elo number (the Arena shows rank titles).
- **Docs:** `storyboards/tiktok-series-3.md` (claims and timings), `captions/tiktok-series-3.md` (days 21–39, AI
  labels), production report section 10.

**3. Tested and passed:** all ten rendered by `render-all.mjs`: 1080 × 1920, 30 fps, H.264/AAC, 31–40 s, true peak
≤ −2.1 dBTP, loudness −16.7 to −19.3 LUFS, no black frames. Half-size previews were checked at every voice line and
the overlaps found were fixed; the voice was measured in the final mix. Campaign type-check, `npm run build` and
`npm test` pass.

**4. Not done / found:** nobody has listened to it or checked the Malay as a native speaker. The voice comes from
Edge's free read-aloud service. Bug seen while filming, NEEDS VERIFICATION: tapping another player's name tag
(`src/world3d/OtherPlayers.tsx`) seems to also trigger the ground's tap-to-move (`src/world3d/World3D.tsx`), so your
hero walks while the card opens. The four test accounts stay (marked as test accounts; their guardian link removed).

## Session 12 Dec 2026: Malay voice-over for TikTok videos 5–10

**1. What:** the owner asked "add the malay voice-over too" for videos 5–10, on branch `tiktok-voice-2`. All in
`marketing/eduventure-campaign/`; no game code changed.

**2. Made:**
- **Voice-over:** 47 Malay lines in `source/voiceover/tt2.json`, read by the same Malaysian neural voice as videos
  1–4 (Osman, through `tts.mjs --edge`), files in `assets/audio/vo/tt2/`. Each line is burnt in as a subtitle, and
  the music dips under it. The end cards now carry "Suara latar dijana AI". WORKING (rendered and measured).
- **Layout:** the small labels moved up to sit above the subtitles. Three labels the voice now says at the same
  moment were dropped (CERAH → HUJAN, MISI PERTAMA, GANJARAN). Video 9's quest clip was raised so the subtitle
  clears Tok Rowan's dialog, and its "Setiap cabaran…" line moved onto the win cutscene so no answer is covered.
- **Docs:** the posting guide now asks for each platform's AI label (TikTok, Instagram, YouTube); storyboard and
  production report section 9 updated.

**3. Tested and passed:** all six re-rendered: 1080 × 1920, 30 fps, H.264/AAC, 26–34 s, true peak ≤ −1.5 dBTP,
loudness −17 to −18 LUFS, no black frames (`render-all.mjs`). Half-size previews were checked at every voice line,
and the voice was measured in the final mix. Campaign type-check, `npm run build` and `npm test` pass.

**4. Not done:** nobody has listened to it or checked the Malay as a native speaker. The voice comes from Edge's
free read-aloud service, as in videos 1–4; with an Azure key it can be regenerated through the paid service.

## Session 12 Dec 2026: six more Malay TikTok videos (5–10)

**1. What:** the owner's second video brief ("Videos 5–10 … make all of this in malay"): six 9:16 videos in
Malaysian Malay with music and short captions, built from real gameplay, on branch `tiktok-videos-2`. All in
`marketing/eduventure-campaign/`; no game code changed.

**2. Made:**
- **The videos:** 5 a living world (weather, festivals), 6 building your island (gather, craft, build, upgrade),
  7 play anywhere (computer, phone joystick, tap to move), 8 every subject (Malay, General Knowledge, Maths, Science,
  English, Japanese, Mandarin, Arabic, Python), 9 beginner to legend (first quest, Leaf Crown, level-up,
  achievements), 10 behind the world (21 Nov vs 12 Dec, then the feedback form). Exports in
  `marketing/eduventure-campaign/exports/tiktok/eduventure-tiktok-5…10-*.mp4` (not in git). WORKING.
- **Real footage only:** new recording scripts `source/recording/tt-v5…tt-v10-*.capture.ts` (shared helpers in
  `play.ts`), recorded in Malay against the live project. The feedback form is filled in on camera but never sent.
  Recording helpers now cope with monsters that wander off before a battle starts and can re-take single shots
  (`TT_ONLY`).
- **Docs:** storyboard, claim sources and shot timings (`storyboards/tiktok-series-2.md`), posting guide for days
  9–19 (`captions/tiktok-series-2.md`), production report section 9.

**3. Tested and passed:** each video renders at 1080 × 1920, 30 fps, H.264/AAC, 26–34 s (inside each video's
brief), true peak ≤ −1.5 dBTP, no black frames (`render-all.mjs` checks); quarter-size previews checked second by
second for overlaps; campaign type-check passes.

**4. Not done:** nobody has listened to the videos or read the Malay as a native speaker. No voice-over (offered as a
later addition).

**5. Game bugs seen in the footage (not fixed):** the battle card's subject chip shows `malay_language` instead of
"Bahasa Melayu" (the `battle.subject` names cover four subjects); the generic window's close button has the
untranslated label "Close".

## Session 12 Dec 2026: four Malay TikTok videos

**1. What:** the owner's TikTok brief ("make video for me to make people play my games and i want to post it on
tiktok"): four 9:16 videos of 27–29 s in Malaysian Malay (voice-over and subtitles), on branch `tiktok-videos`. All in
`marketing/eduventure-campaign/`; no game code changed.

**2. Made:**
- **The videos:** 1 the reveal, 2 learning through battles, 3 playing with friends, 4 how to start (website, "Main
  percuma", the APK). Exports in `marketing/eduventure-campaign/exports/tiktok/eduventure-tiktok-1…4-*.mp4` (not in
  git). WORKING.
- **Real footage only:** new recording scripts (`source/recording/tt-*.capture.ts`) recorded the game in Malay against
  the live project and room server, plus the live website. The friends recording uses two teen test accounts
  approved by the owner's admin account (guests can't add friends), unlinked afterwards; two left by an interrupted
  run were unlinked by hand the same way.
- **Docs:** storyboards and claim sources (`storyboards/tiktok-series.md`), posting guide with day-1/3/5/7 captions,
  pinned comments and hashtags (`captions/tiktok-series.md`), production report section 8, voice credit.

**3. Tested and passed:** each video renders at 1080 × 1920, 30 fps, H.264/AAC, 27–29 s, true peak ≤ −1.2 dBTP, no
black frames (`render-all.mjs` checks); contact sheets checked for overlaps; links checked HTTP 200 on 12 Dec.

**4. Not done:** nobody has listened to the videos or read the Malay as a native speaker; both are on the pre-post
checklist. The voice is Edge's read-aloud voice (licence caveat in `asset-credits.md`).

## Session 12 Dec 2026: the last Phase 8 items fixed

**1. What:** the two items left open by the session below, on branch `cleanup-8b` (the owner asked: "fix the
remaining Phase 8 items too"). Migration `20261212110000_event_rewards_cascade.sql`, pushed to the live project.

**2. Implemented** (decision #97, added 12 Dec):
- **Deleting a teacher's account** in the Supabase dashboard now works after a student has claimed one of their
  class challenge rewards. The claim records go with the challenge; the XP and gold paid stay. WORKING.
- **Event goal type:** the subject, topic and island of a goal are marked optional, matching what the server sends
  (it leaves empty ones out). No visible change. WORKING.

**3. Tested and passed** (see [TESTING_REPORT.md](TESTING_REPORT.md)):
- `class-ok.sql` failed first with the foreign-key error, then passed after the migration;
- unit 898 passed and 1 skipped; build and `pages ok`;
- server tests for class challenges, classes, events and analytics (22 tests);
- the class challenge and events browser tests;
- `problems: 0`; events, team fight, expedition and analytics checks `ok=t`.

**4. Still open from Phase 8:** nothing.

## Session 12 Dec 2026: Phase 8 leftovers fixed (class challenges)

**1. What:** the two Phase 8 leftovers, on branch `cleanup-8` (the owner asked: "fix the Phase 8 leftovers too").
Migration `20261212100000_class_challenge_leftovers.sql`, pushed to the live project.

**2. Implemented** (decision #97, added 12 Dec):
- **A reason on the card:** a finished class challenge the student can't claim, because the class was archived or
  they left it, now says "You're no longer in this class (or it has closed), so this reward can't be claimed" (7
  languages) while the claim window is open. WORKING.
- **Cheaper counting:**
  - a class challenge wakes the right-answer counting only for its own class's members (`events_on_for`);
  - the counting looks only at events running now or previewed (`event_count`), through a new index on `ends_at`.

  Before, every event ever made was searched, for every player, while any class had a challenge. WORKING; behaviour
  otherwise unchanged.

**3. Tested and passed** (see [TESTING_REPORT.md](TESTING_REPORT.md)):
- unit 898 passed and 1 skipped; build and `pages ok`;
- the 16 server test files touching events or answering;
- the events, Lost Treasure and class challenge browser tests;
- `problems: 0`;
- every database check, with `class-ok` covering the two new cases.

**4. Found on the way:** a test-only Lost Treasure left running by a browser test that failed earlier today made the
expedition server test fail. I ended it, and the test then passed 12 of 12. Only test accounts could see it.

**5. Still open from Phase 8** (not asked for): deleting a teacher's account in the Supabase dashboard fails once a
student has claimed their challenge's reward (the app has no account deletion), and a harmless typing detail in the
event goal type.

## Session 12 Dec 2026: the sign-in check's small issues fixed

**1. What:** the three minor issues the Phase 10 review left for later, on branch `cleanup-10` (the owner asked: "fix
the small issues left for later").

**2. Implemented** (decision #99; the check is still switched off until launch):
- **Language:** Cloudflare's box uses the game's language, not the browser's. All 7 game languages are on
  Cloudflare's list. WORKING with Cloudflare's test key (Malay checked).
- **Keyboard and screen readers:** while the box asks for a click, the page behind is inert. Focus moves to the box,
  labelled "Quick check that you're a person" in 7 languages, and Tab stays inside it until it's done or cancelled.
  WORKING with Cloudflare's test key.
- **Message:** a check Supabase can't complete (no token, or Cloudflare unreachable, which come back as a server
  error) shows the check message instead of "Something went wrong". WORKING in unit tests. NEEDS VERIFICATION with the
  real keys on launch day.

**3. Tested and passed** (see [TESTING_REPORT.md](TESTING_REPORT.md)): unit 897 passed and 1 skipped; build and
`pages ok`; the first-run, offline and website browser tests; the keyboard and Malay check with Cloudflare's script.
The server tests weren't rerun: nothing on the server changed.

**4. Still left for later:** the Phase 8 leftovers: no reason shown for an archived class, and date filters on the
counting.

## Session 12 Dec 2026: Phase 10 built (release preparation)

**1. Current phase:** Phase 10 (public release preparation), on branch `phase10-release`. The owner chose "website
plus APK, proceed": no Google Play for now. Design `docs/superpowers/specs/2026-12-12-release-prep-design.md`, plan
`docs/superpowers/plans/2026-12-12-release-prep.md`.

**2. Implemented this session** (decision #99):
- **Sign-in protection ready to switch on:** a Cloudflare Turnstile check runs only when a sign-in needs a token, for
  guest start, sign-up, log-in and the password reset email.
  - It is invisible unless Cloudflare wants a click. Then the box shows centred, the page behind is blocked, and
    Cancel ends the attempt.
  - A script that hasn't loaded after 15 seconds ends the attempt.
  - The APK keeps the check inside the app (`allowNavigation`).
  - Off until the owner adds the site key: WORKING with Cloudflare's test keys. NEEDS VERIFICATION with the real keys
    on launch day.
- **Class challenges:** the helpers line reads "Players who have helped: N" in all 7 languages. It used to read "1
  classmates have helped". WORKING.
- **Privacy page** (12 Dec): names the sign-in check. WORKING.
- **RELEASE_CHECKLIST:**
  - part B: today's statuses;
  - part C: real-phone steps for Phases 2–9;
  - part D: the launch day in order, with the site key shipped and checked before the secret is switched on.
- **Fixed after the whole-branch review:**
  - the launch steps switched protection on before the site sent the check, which would have broken every sign-in;
  - the advice to put the site key in `.env.local` would have broken local tests and sign-ins;
  - the test-project step missed anonymous sign-ins, question publishing and the test accounts;
  - the APK could have opened the check in Chrome;
  - a check box left on screen let taps through to the page behind;
  - a stalled script had no time limit.
- **A flaky timing test** in the team fight (`coop.test.tsx`) now times from before the render.

**3. Tested and passed** (see [TESTING_REPORT.md](TESTING_REPORT.md)):
- unit 895 passed and 1 skipped, also with a site key set; build, and `pages ok`;
- all 44 server test files (274 tests);
- all 20 online browser test files (49 tests). `island` and `events` failed in the batch and passed on their own;
  their two leftover test drafts were deleted;
- two-player tests, 2 passed;
- offline and website, 6 passed;
- `problems: 0`;
- every database check passes;
- the Turnstile check in a real browser with Cloudflare's test keys, in English and Arabic, at 740 × 360.

**4. Left for later** (noted by the review, not fixed):
- if Cloudflare is down, or an old page sends no check, Supabase answers with an error shown as "Something went
  wrong";
- Cloudflare's box follows the browser's language, not the game's;
- keyboard users may reach the box last (its frame may be out of reach for focus);
- the Phase 8 leftovers: no reason shown for an archived class, and date filters on the counting.

**5. The owner's next steps:**
- publish Fractions Week by Monday 14 Dec, and the Lost Treasure clues before 21 Dec;
- then launch day, RELEASE_CHECKLIST part D.

## Session 9 Dec 2026: Phase 9 built (the owner's numbers)

**1. Current phase:** Phase 9 (analytics and optimisation), on branch `phase9-analytics`. Design
`docs/superpowers/specs/2026-12-09-analytics-design.md` and plan `docs/superpowers/plans/2026-12-09-analytics.md`,
both approved by the owner (option A: numbers and real frame rates; live updates wait).

**2. Implemented this session** (decision #98):
- **`/admin` → Player numbers → Events:** each festival, challenge or Lost Treasure on in the shown days, with who
  played during it, who took part and who finished. Test-only events and class challenges left out. WORKING.
- **Learning gains:** topics that reached Improving, Confident or Mastered for the first time each day, and per
  player who played. Counted by the server from 9 Dec 2026. WORKING.
- **Frame rates:** the world sends one reading per graphics setting a visit (after 20 s, over 30 s of play), at most 3
  per player a day; `/admin` shows them by web or Android app, phone, tablet or computer, and setting, in bands. WORKING.
- **Real players only,** as totals that never name anyone; no device model, browser or screen size kept. The privacy
  page says so, in English and Malay. WORKING.
- **Fixed after the whole-branch review:**
  - a topic bouncing around 60% was counted as a new gain each time it rose again;
  - the 5-minute limit lost the reading for the level Auto settled on, and still allowed 288 a day;
  - the slowest phones (under about 4 frames a second) would never have sent a reading;
  - the privacy line didn't say web or Android app.
- **No real players yet,** so every new section shows its empty state: NEEDS VERIFICATION once players arrive.
- **Not built (by choice):** live updates for chat and duels wait until players online justify them; frame-rate
  improvements wait for the first readings from real phones.

**3. Tested and passed:** see [TESTING_REPORT.md](TESTING_REPORT.md):
- unit 885 passed and 1 skipped (175 files);
- build, and `pages ok`;
- all 44 server test files (274 tests), with the new `analytics.test.ts`;
- all 20 online browser test files (49 tests);
- two-player tests, 2 passed;
- offline and website, 6 passed;
- `problems: 0`;
- `analytics-ok.sql` and the class, team fight, event, expedition, focus, notebook, mission, party and festival checks
  all pass; `names-ok` and `text-ok` report `wrong: 0`.

**4. Left for later** (noted by the review, not fixed):
- frames still count while a dialogue or settings panel pauses the world (it is still drawn);
- a festival row added later without a publish time would run but be missing from Events;
- the Events table has no Kind column, and shows the planned end for an event ended early;
- a few database-check cases (an event ended early or before the shown days, a draft, a daily festival mission);
- each player's daily-limit row is kept until the account is deleted (a clean-up line could clear old days).

## Session 9 Dec 2026: Phase 8 built (class challenges)

**1. Current phase:** Phase 8 (classroom events), on branch `phase8-classes`. Design
`docs/superpowers/specs/2026-12-09-class-challenges-design.md` and plan
`docs/superpowers/plans/2026-12-09-class-challenges.md`. The owner left the design calls to me ("it up to you") and
approved the design.

**2. Implemented this session** (decision #97):
- **Class challenges on the Teacher page:** a teacher sets one of their classes a challenge:
  - **Everyone's challenge:** each student answers 5–50 right;
  - **Class goal:** the class answers 10–2000 right together.
  - A subject, an optional topic, and 3, 7 or 14 days. One at a time per class; **End now** stops it. WORKING.
- **Counting by the server:** right answers in that subject or topic, from the start, by current members of the
  unarchived class. WORKING.
- **Reward:** 100 XP and 50 gold, claimed in the Event Hub. A class goal pays students with 3 or more right answers. One
  class reward per student a week. WORKING.
- **Students see it in the Event Hub:** the class's name, their own count and, for a class goal, the class total and
  how many have helped. Never another child's name. WORKING.
- **The teacher's card:** each student's progress and the class total. The last challenge's results stay above the
  form after it ends. WORKING.
- **`/admin` → Player numbers:** challenges started and rewards claimed. WORKING.
- **Fixed after the whole-branch review:**
  - a target could be more than the questions in a topic, so nobody could finish;
  - a "claim from" date showed on unfinished cards, or after the claim window closed;
  - the teacher lost the results when a challenge ended.
- **Also fixed:** two out-of-date SQL checks (`missions-ok` picked a hidden account; `festival-moved` had written to
  the festivals view since the events phase).
- **No real class has used it yet:** NEEDS VERIFICATION with a real teacher and class.

**3. Tested and passed:** see [TESTING_REPORT.md](TESTING_REPORT.md):
- unit 872 passed and 1 skipped (173 files);
- build, and `pages ok`;
- all 43 server test files (270 tests);
- all 20 online browser test files (49 tests), with the new `classChallenge.spec.ts`;
- two-player tests, 2 passed;
- offline and website, 6 passed;
- `problems: 0`;
- `class-ok.sql` and the team fight, event, expedition, focus, notebook, mission, party and festival checks all pass;
  `names-ok` and `text-ok` report `wrong: 0`.

**4. Left for later** (noted by the review, not fixed):
- a student whose class is archived, or who is removed, after finishing sees "Finished" with no Claim and no reason;
- "1 classmates have helped": the helpers line counts the student and has no singular;
- counting looks through every event ever made on each right answer while any class challenge is live (fine now;
  add date filters and an index before many schools join);
- deleting a teacher's account in the Supabase dashboard fails once a student claimed their challenge's reward (the
  app has no account deletion);
- a typing detail in the event goal type (harmless).

## Session 9 Dec 2026: clean-up after Phases 6 and 7

**1. What:** the small issues the Phase 6 and 7 reviews left for later, on branch `cleanup-6-7` (the owner's choice:
"clean up first and then continue phase 8").

**2. Fixed** (each with a test that failed first):
- **Team fights:**
  - a right answer landing just after the win shows the win, not an error;
  - "out" says why (hearts, or away/left);
  - "Fight alone" after "Nobody joined" goes straight to the solo fight;
  - the level-up after a teammate's final hit;
  - the join pop-up waits for the server to know the player arrived;
  - Cancel at the moment of the 30-second start takes the leader out;
  - an unfinished solo fight's refusal says how to end it.
- **Parties:**
  - a stranger hears only "Only friends can be invited";
  - a blocked player's party lines are gone for the blocker;
  - the unused room option is removed;
  - a landscape check of the HUD with a party.
- **Notebooks:**
  - leaving the world closes an open notebook;
  - a slow first load can't overwrite a find;
  - pages carry their language for screen readers;
  - page turns are announced and keep focus;
  - notices start fresh for another account;
  - `/admin` shows the Malay writer;
  - each notebook is counted once per achievement check;
  - clearer Arabic and achievement wording.
- **Not done:** a fight leader's deleted account deleting the fight, since the app has no account deletion.

**3. Tested and passed:** unit 859; build and `pages ok`; all 42 server test files (267 tests); all 19 online browser
test files (47 tests); two-player 2; offline and website 6; `problems: 0`; every SQL check `ok=t`.

## Session 9 Dec 2026: Phase 7 built (explorer's notebooks)

**1. Current phase:** Phase 7 (W1, the small world additions), on branch `phase7-lore`. Design
`docs/superpowers/specs/2026-12-09-lore-books-design.md` and plan `docs/superpowers/plans/2026-12-09-lore-books.md`,
both approved by the owner.

**2. Implemented this session** (decision #96):
- **Five explorer's notebooks**, one per place, on reading stands beside landmarks; five pages each in English and
  Malay, every fact with its source. WORKING.
- **Pages by learning:** page 1 when found; pages 2–5 at 5, 15, 30 and 50 different right answers in the island's
  subjects (Greenhaven: any), counted by the server from the whole answer history. WORKING.
- **Rewards:** five pet charms (page 3, reward-only), five museum keepsakes (a finished book), the notebook
  achievements and Lore Keeper. WORKING.
- **Journal → Lore,** the reader and one notice per load of new pages and rewards. WORKING.
- **`/admin` → Lore pages:** read, publish, or send back to review. WORKING.
- **The 25 pages are in review:** NOT published. Publishing them is the owner's step.
- **Fixed after the whole-branch review:**
  - the new-pages notice was hidden under the reader or over the achievement card;
  - the reward pages might not fit a phone;
  - three corrections to the notebook text.
- **Also fixed:** the Journal's achievements fit phones again (the notebook achievements are under "collection", and
  the heading is icon-only on phones).

**3. Tested and passed:** see [TESTING_REPORT.md](TESTING_REPORT.md):
- unit 850 passed and 1 skipped (172 files);
- build, and `pages ok`;
- all 42 server test files (267 tests);
- all 19 online browser test files (46 tests);
- two-player tests, 2 passed;
- offline and website, 6 passed;
- `problems: 0`;
- `lore-ok.sql` and the party, team fight, event, mission and focus checks all `ok=t`.

**4. Left for later:**
- **the owner's review of the 25 pages** (steps in [TESTING_REPORT.md](TESTING_REPORT.md)): NEEDS VERIFICATION;
- noted by the review, not fixed:
  - web Back with a notebook open can reopen it on return (or say "There's no notebook here" after a trip);
  - a slow first notebook load can overwrite a find (the panel stays on Loading…);
  - page text has no `lang` attribute for screen readers in other languages;
  - notices already shown aren't reset on sign-out (a second account on a shared tablet could miss one);
  - `/admin` doesn't show the Malay writer name on page 1's row;
  - achievement counting checks each notebook twice per call;
  - turning a page isn't announced to screen readers, and Next disables under keyboard focus on page 5;
  - the Arabic locked-page lines need the plural for 3–10, and the notebook achievements say "Read every page" though
    pages count once reached.

## Session 8 Dec 2026: Phase 6 built (parties and the team boss fight)

**1. Current phase:** Phase 6 (co-op), on branch `phase6-coop`. Design
`docs/superpowers/specs/2026-12-08-co-op-party-design.md` and plan
`docs/superpowers/plans/2026-12-08-co-op-party.md`, both approved by the owner.

**2. Implemented this session** (decision #95):
- **Parties of 2–4 friends** (each a friend of every other member, with the friend and age rules checked on every
  poll): invitations from Friends or the Party panel, members' islands shown only to the party, Go to leader, eight
  party lines, leave, offline after 30 s and removed after 5 min. WORKING.
- **Same island, same room copy:** a member arriving on the leader's island joins the leader's copy. WORKING.
- **The team boss fight:** Fight together at any island boss, a 30-second join window, own questions and own hearts,
  shared hits, out after 60 s unseen, ended after 90 s, paid by share from 3 right answers (shared daily limit), and
  the Better together achievement. WORKING.
- **`/admin` → Player numbers:** team fights started, won, lost and abandoned, and right answers per fighter. WORKING.
- **Privacy:** the privacy page says a party sees which island you are on. WORKING.
- **Fixed after the whole-branch review:** a called-off fight left joined members on "Waiting for …"; blocks, a
  parent's hide and bans now hold inside a running fight (migration `20261208100400_coop_safety.sql`).
- **Test set-up:** the website's dev server has its own Vite cache (`events.spec.ts` failed because it and the game's
  server re-bundled over each other at start, on `main` too).
- Community goals (E2) and Restore the Forgotten Kingdom (E3): NOT IMPLEMENTED, waiting for real players.

**3. Tested and passed:** see [TESTING_REPORT.md](TESTING_REPORT.md):
- unit 828 passed and 1 skipped (168 files);
- build, and `pages ok`;
- all 41 server test files (260 tests);
- all 19 online browser test files (44 tests);
- the two-player tests (`npm run test:e2e:mp`), 2 passed, including the new team-fight test on two browsers;
- offline and website browser tests, 6 passed;
- `problems: 0`;
- `party-ok.sql`, `coop-ok.sql`, `events-ok.sql`, `missions-ok.sql` and `focus-ok.sql` all `ok=t`.

**4. Left for later:**
- **the owner's two-phone test** (steps in [TESTING_REPORT.md](TESTING_REPORT.md)): NEEDS VERIFICATION. Phase 6
  isn't reported as tried by real people until it passes;
- noted by the review, not fixed:
  - a right answer landing just after the final hit shows "This fight has ended" over the win and isn't counted;
  - "You're out of hearts" also shows to a fighter who is out for being away or leaving;
  - "Fight alone" after "Nobody joined" can show the together/alone choice again;
  - the level-up after a teammate's final hit can show the wrong level;
  - Cancel at the very moment of the 30-second start leaves the leader in the fight;
  - the join pop-up can show a moment before the server knows the member arrived;
  - inviting a stranger says "can't join parties" before "only friends";
  - a blocked player's last party lines stay in the blocker's list until newer ones replace them;
  - an unfinished solo boss run blocks team fights without saying how to end it;
  - deleting a fight leader's account deletes the fight (the app has no account deletion);
  - an unused room-client option, and no landscape check of the HUD with the party chip.

## Session 8 Dec 2026: Phase 5 built (the Lost Treasure Expedition)

**1. Current phase:** Phase 5 (the first signature event), on branch `phase5-treasure`. Design
`docs/superpowers/specs/2026-12-07-lost-treasure-design.md` and plan
`docs/superpowers/plans/2026-12-07-lost-treasure.md`, both approved by the owner.

**2. Implemented this session** (decision #94, guide [EVENT_SYSTEM.md](EVENT_SYSTEM.md) → Expeditions):
- **Expeditions in the database:** an expedition kind of event, the clue, fragment and player tables (closed to
  players), and `my_expedition`, `dig` and `open_vault` deciding everything on the server. WORKING.
- **Clues as content:** `content/expeditions/lost-treasure.json` (five clues, three age-group versions each, in English
  and Malay) and `npm run gen:expedition`. WORKING.
- **In the game:** the Expedition button and Map panel, Dig, the Event Hub card, the door on Greenhaven, the vault, the
  treasure panel and Wear it. WORKING.
- **Rewards:** the Explorer's hat (reward-only), Treasure Seeker, and the Treasure Map museum exhibit. WORKING.
- **`/admin`:** the expedition in Events (dates, levels, age groups, Schedule, End now, a report per age group) and
  Expedition clues (read and publish). WORKING.
- **The Lost Treasure Expedition** (21 December 2026 to 3 January 2027) is a **draft**, its five clues **in review**.
  NOT published: reviewing the clues and scheduling it are the owner's decisions.

**3. Tested and passed:** see [TESTING_REPORT.md](TESTING_REPORT.md):
- unit 799 passed and 1 skipped (165 files);
- build, and `pages ok`;
- all 39 server test files (242 tests);
- all 18 online browser test files (44 tests), including the new expedition test for a child, a teen and an adult;
- offline and website browser tests, 6 passed;
- `problems: 0`;
- `events-ok.sql`, `expedition-ok.sql`, `missions-ok.sql` and `focus-ok.sql` all `ok=t`.

- **Fixed after the whole-branch review:**
  - the vault showed the player's My island builds and Build button;
  - the hint appeared without a word (Dig now says so);
  - the door showed all year (now a boulder until the fifth fragment, as designed);
  - the Map now says where the door is (Lereng Batu);
  - Dig covered the minimap on the smallest phones, and the Expedition button's name didn't match its text;
  - `expedition-ok.sql` would have failed once the clues were published.

**4. Left for later:**
- the clue wording, spots and landmarks need the owner's review before publishing (Malay included);
- noted by the review, not fixed:
  - if an expedition ends mid-session, Dig says "Couldn't dig" until the player leaves the world;
  - a player who levels past an expedition's top level keeps a Dig that always fails (the first expedition has no
    level or age limits);
  - a live expedition's end can't be moved while a clue is back in review;
  - rain, leaves or butterflies can appear inside the vault (it uses the village's weather);
  - in the 7 days after the end, the Event Hub card has no way back in, and the Map shows a past end date;
  - your own preview of the real expedition counts in its report and makes deleting that draft fail;
  - `gen:expedition` doesn't send a clue back to review when only its subject changes, nor rename an existing event;
  - screen readers may not announce Dig's result;
  - a player in an old expedition's 7-day window doesn't see a new one until they open the old vault;
- clue text is English and Malay only; the other five languages show the English;
- `/admin`'s clue review shows one expedition; listing several waits for a second expedition.

## Session 7 Dec 2026: Phase 4 finished (the event system)

**1. Current phase:** Phase 4 (the event system), on branch `phase4-events`. Design
`docs/superpowers/specs/2026-12-07-event-system-design.md` and plan
`docs/superpowers/plans/2026-12-07-event-system.md`, both approved by the owner.

**2. Implemented this session** (decision #93, guide [EVENT_SYSTEM.md](EVENT_SYSTEM.md)):
- **Events in the database:** challenges made in `/admin`, and the festivals, now rows in the same `events` table. The
  old `festivals` table is a read-only view. WORKING.
- **Goals counted by the server:** right answers (any, a subject, a topic), battles won (any, an island), harvests,
  lessons and story quests, each source once. WORKING.
- **Event Hub** (`/events`, from Home, the phone lobby and the Journal): on now, coming up, past, and Claim. WORKING.
- **`/admin` → Events:** make, edit, preview, schedule, end, delete (drafts) and report, with every change in the
  history. Festivals' dates are edited there. WORKING.
- **Rules on the server:** caps (3 goals, 300 XP, 150 gold, one shop item), levels and age groups, a live event's goals
  locked, a 7-day claim window. WORKING.
- **The first event, "Fractions Week",** saved as a **draft** for 14 to 20 December. NOT published: that is the
  owner's decision.
- **Fixed after the whole-branch review:**
  - the Malay names and descriptions never showed;
  - a played event vanished from the hub once the player could no longer take part;
  - "Stop preview" could disappear for an ended or hidden test event;
  - server checks for every goal kind and for claiming a draft;
  - the guide's advice on limiting an event by school level.

**3. Tested and passed:** see [TESTING_REPORT.md](TESTING_REPORT.md):
- unit 765 passed and 1 skipped (767 after the review fixes);
- build, and `pages ok`;
- all 38 server test files (230 tests);
- all 17 online browser test files (41 tests);
- offline and website browser tests, 6 passed;
- `problems: 0`;
- `events-ok.sql`, `missions-ok.sql` and `focus-ok.sql` all `ok=t`.

**4. Left for later:**
- topic goals depend on the player's level (players are asked questions for their own level): Fractions is mostly
  primary, so Fractions Week is in effect for primary players;
- event names and descriptions are in English and Malay only; the other five languages show the English;
- noted by the review, not fixed:
  - a goal with a target of 1 reads "Finish 1 lessons" (no plurals yet);
  - each server-test run leaves about 8 ended test events, and the counting cost grows slowly with them;
  - a removed admin's leftover preview still shows them the draft (no reward can be claimed from it);
  - a live event's end or wording can't be changed if its questions are retired below a goal's target mid-event.

**5. Still to do (owner):**
- check Fractions Week (preview it), then **Schedule** it if you want it to run;
- as before: custom SMTP, the backup check, naming moderators, the real-phone test, a lawyer's check of Privacy and
  Terms, and the guest sign-in limit.

## Session 6 Dec 2026: Phase 3 finished (daily and weekly variety)

**1. Current phase:** Phase 3 (daily and weekly variety), on branch `phase3-variety`. Design
`docs/superpowers/specs/2026-12-06-mission-rotation-design.md` and plan
`docs/superpowers/plans/2026-12-06-mission-rotation.md`, both approved by the owner. The owner chose the "balanced"
missions: one learning, one recent, one new.

**2. Implemented this session** (decision #92):
- **Each player's own missions,** chosen by the server each day and week from a larger pool, and always doable.
  WORKING.
- **New kinds:** monsters on a named island, harvesting, lessons, and a subject over the week. WORKING. **Visiting a
  friend's island** is built and counted, but switched off: the game has no way to share a friend's island code yet.
  NOT IMPLEMENTED (switched off by design).
- **Swap:** one unfinished daily mission a day. WORKING.
- **`/admin`:** missions done per day, and the kinds of activity per player per week. WORKING.
- **[REWARD_ECONOMY.md](REWARD_ECONOMY.md)** replaces the 30 Nov review: the numbers are rechecked, and so is the
  streak wording (all rules met).
- **Fixed after the whole-branch review:**
  - the battle's "Mission complete" note showed `{{target}}`;
  - the visit mission was often impossible;
  - a SQL test was picking only once.

**3. Tested and passed:** see [TESTING_REPORT.md](TESTING_REPORT.md):
- unit 749 passed and 1 skipped;
- build, and `pages ok`;
- all 37 server test files (219 tests);
- all 16 online browser test files (40 tests);
- offline and website browser tests, 6 passed;
- `problems: 0`;
- `missions-ok.sql` and `focus-ok.sql` both `ok=t`.

**4. Left for later (noted by the review, not fixed):**
- a "Visit island" button in the friend list, which would let the visit mission come back;
- a double tap on Swap can show "Couldn't swap" after a swap that worked;
- the swapped note isn't kept across screens;
- a subject mission's subject is weighted by how many topics it has;
- a new player's recent and new missions can both be battles;
- the learning mission can't be swapped after a change of subjects makes it impossible;
- `missions-ok.sql` doesn't check what "recent" and "new" mean;
- `phone-fit` uses random missions rather than a fixed worst case.

**5. Still to do (owner):** as before: custom SMTP, the backup check, naming moderators, the real-phone test, a
lawyer's check of Privacy and Terms, and the guest sign-in limit.

## Sessions 5–6 Dec 2026: Phase 2 finished (educational intelligence)

**1. Current phase:** Phase 2 (educational intelligence), on branch `phase2-learning`. Design
`docs/superpowers/specs/2026-12-05-learning-intelligence-design.md` and plan
`docs/superpowers/plans/2026-12-05-learning-intelligence.md`, both approved by the owner. The owner chose: a suggestion
leads into the world (option A), and the learning rules stay in the app (option 1).

**2. Implemented this session** (how it works: [LEARNING_SYSTEM.md](LEARNING_SYSTEM.md)):
- **"Next for you"** on Home, the phone lobby, My learning, the battle end card and the lesson end: one topic and why.
  **Go there** sets a focus topic, boosted 4× in battles until the player's day ends or 5 answers (decision #90).
  WORKING.
- **Learning summary** in the battle end card (x of y right, up to 3 topics with their level, one to revise) and at
  the end of a lesson (steps right first time). WORKING.
- **Duel answers count as practice,** once per question per day, with no rewards (decision #91). WORKING.
- **Knowledge Tree:** links between paths, a Next marker, and a sheet for every topic with **Focus on this**; nothing
  is locked. WORKING.
- **Parents** see mastery by subject and the child's next topic; the child is told. WORKING.
- **Teachers** get a Mastery grid per subject and a CSV download (on the website; the Android app points there).
  WORKING on the web; the CSV in the APK is NOT IMPLEMENTED by design.
- **`/admin`** counts players who follow a suggestion and come back to a weak topic within 7 days. WORKING.
- **Docs:** `LEARNING_SYSTEM.md`, decisions #89–91, the architecture notes, the changelog.
- **Fixed after the whole-branch review:** question picking slowed as focus history grew; "0 days ago"; a misleading
  empty suggestion; the CSV button in the Android app.

**3. Tested and passed:** see [TESTING_REPORT.md](TESTING_REPORT.md):
- unit 742 passed and 1 skipped;
- build, and `pages ok`;
- all 37 server test files (217 tests);
- all 16 online browser test files (40 tests);
- offline and website browser tests, 6 passed;
- security check `problems: 0`, and the new `focus-ok.sql` check `ok=t`.

**4. Left for later (noted by the review, not fixed):**
- the class report also sends each topic's last-practised time, which the grid doesn't use;
- `/admin`'s "Followed a suggestion" also counts topics chosen in the tree, and "Back to a weak topic" is always 0
  for today (it counts 1–7 days later);
- the battle summary doesn't name the island when the suggestion is elsewhere (it shows after **Focus on this**);
- while a focus is active, Home has no button to sail to it;
- the topic sheet says "Not at your level yet" while the topics are still loading;
- boss battles have no learning summary;
- a player whose subjects have no skill tree, and who has tried every open topic, sees "Nothing to suggest right now"
  until a topic is due (usually a day or two).

**5. Still to do (owner):** as after Phase 1: custom SMTP, the backup check, naming moderators, the real-phone test,
a lawyer's check of Privacy and Terms, and the guest sign-in limit.

## Session 5 Dec 2026 (part 3): Phase 1 finished (public readiness)

**1. Current phase:** Phase 1 (reliability and public readiness), on branch `phase1-readiness`. The owner decided:
no CAPTCHA until the public launch (decision #88).

**2. Implemented this session:**
- **Terms of use** at `/terms`, in English and Malay, linked beside Privacy in the game and the website footer
  (decision #87).
- **The privacy page** brought up to date: friends, friend chat, the arena leaderboard, island visits, the room
  server, the time zone, and the owner's totals.
- **Player numbers in `/admin`** (decision #85): the `admin_stats` server function counts real players day by day
  (new, active, questions, right answers, first wins, first quests) and next-day and 7-day returns. Admins only;
  test accounts left out.
- **Friend messages deleted after 30 days** by a daily job, `tidy-friend-messages` (decision #86, pg_cron).
- **Security review:** [SECURITY_REVIEW.md](SECURITY_REVIEW.md) and a repeatable check, `tests/sql/security-ok.sql`.
- **Release checklist** with a real-phone test for the owner: [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md). Also new:
  [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md), [CHANGELOG.md](CHANGELOG.md).
- **Fixed** (each found by a browser test):
  - the Journal's missions on a sideways phone (now paged three at a time);
  - World Settings on small phones with a large font;
  - the festival chip's spoken name;
  - the welcome page crashing when its 3D hero failed to download.

**3. Tested and passed:** see [TESTING_REPORT.md](TESTING_REPORT.md):
- unit 702 passed and 1 skipped;
- build, and `pages ok`;
- all 36 server test files (205 tests);
- all 16 online browser test files (37 tests);
- offline and website browser tests, 6 passed;
- security check `problems: 0`.

**4. Still to do (owner):**
- custom SMTP;
- check the backups and try a restore;
- name the moderators;
- the real-phone test (checklist part C);
- a lawyer's check of Privacy and Terms, and a contact address;
- lower the guest sign-in limit again if it was raised only for the tests.

The `story` server test failed twice early in the long run and then passed three times. It may be flaky.

## Session 5 Dec 2026 (part 2): lesson publishing and test-account marks

**1. Current phase:** Phase 1 (reliability), on branch `phase1-lessons-tests`. The owner made the two Phase 1
decisions:
- the lessons are reviewed and published in `/admin`, and then the draft switch goes off;
- the tests stay on the live project and mark their accounts.

**2. Implemented this session:**
- **`/admin` lesson review:**
  - a "Publish unit (n)" button, for admins only;
  - a line showing "X of Y lessons published".
- **Test accounts marked** (decision #84): every server test sign-in passes `test: true`, and the app adds it when an
  automated browser makes a guest.

**3. Tested and passed:**
- unit tests: 692 passed, 1 skipped (5 new);
- type-check and build;
- `tests/rls/feedback.test.ts` against the live project, 4 passed;
- the first-run browser test, 1 passed;
- a live query afterwards: the 3 accounts made since the runs started all carry `test: true`, and none is unmarked.

**4. Draft switch off:** the owner reviewed and published all 144 lessons in `/admin`. Migration
`20261205100000_draft_switch_off.sql` then turned `allow_draft_questions` off.

Live checks afterwards:
- 144 lessons and 630 questions are published, none waiting;
- the switch reads `false`;
- `academy`, `language` and `battles` server tests: 26 passed, so guests still get lessons and battles.

Audit finding C1 (unreviewed content served) is **fixed**.

## Session 5 Dec 2026: Phase 0 of the product evolution brief (audit and research)

**1. Current phase:** Phase 0 of the product evolution brief: an audit and research only, with no code changes
(branch `phase0-audit`).

**2. Implemented this session:**
- [PRODUCT_AUDIT.md](PRODUCT_AUDIT.md): every system classified A–F with its evidence, the live database counts, and
  the feature opportunities.
- [COMPETITOR_RESEARCH.md](COMPETITOR_RESEARCH.md): Duolingo, Prodigy, Minecraft Education, Roblox, Fortnite and
  Wizard101.
- [FEATURE_PRIORITY_MATRIX.md](FEATURE_PRIORITY_MATRIX.md) and [IMPROVEMENT_ROADMAP.md](IMPROVEMENT_ROADMAP.md).

**3. Tested and passed:** unit tests, 687 passed and 1 skipped (rerun 5 Dec).

**4. Found:**
- **BROKEN (a rule):** `allow_draft_questions` is still on, so all 144 lessons, none of them reviewed, are served
  (live check, 5 Dec).
- **No real measurement possible:** 1,710 of the 1,711 accounts are guests, mostly made by tests, and there are no
  analytics.
- **NOT IMPLEMENTED:**
  - mission rotation (every player gets the same missions every day);
  - a learning summary after battles;
  - duel answers counting towards mastery;
  - a general event system;
  - co-op;
  - a teacher export;
  - a Terms page;
  - CAPTCHA.

**5. Next:** the owner approves or changes the roadmap. Phase 1 (reliability and public readiness) then starts.

## Session 2 Dec 2026: the brand in the game and the Android app

**1. Current phase:** the brand rollout the owner agreed to after the website redesign (branch `game-brand`, decision
#81). The owner chose "new icon and new splash".

**2. Implemented this session:**
- **Android launcher icon:** the compass-and-crystal symbol.
  - An adaptive foreground at every density on the night blue `#0A1640`.
  - Square and round icons for older launchers.
- **Android splash:** the gold logo and "Learn by Playing" on the night sky, at all 11 existing sizes (landscape and
  portrait).
- **The game:**
  - a favicon (SVG, 32 px, 180 px) and the tab title "EDUVENTURE";
  - the symbol beside the name on Welcome and Home.
- **One generator:** `npm run gen:brand` writes the website, game and Android files from `site/brand/art.ts`.

**3. Tested and passed:**
- **Unit tests:** 687 passed, 1 skipped. New brand checks: the game's copies match the website's, the page head links the
  favicon, the Android sizes are right at every density, and the background colour is set.
- **`npm run check:pages`** on the full Pages build. The built game's links carry the `/eduventure/play/` base, and the
  files are in the bundle.
- **`landscape.spec.ts`:** each page's main button fits a sideways phone, including Welcome and Home.
- **Type-check and build.** The Welcome page was checked by eye at 1280 × 720 and 740 × 360.

**4. Implemented but not fully tested:**
- The new icon and splash on a real phone; they need the next APK.
- How the adaptive icon looks under different launcher mask shapes.

**5. Existing features modified:** the Android icon and splash resources, the game's `index.html`, Welcome, Home, and the
brand generator.

**6. Bugs discovered:** none. **7. Bugs fixed:** none.

**8. Remaining blockers:** as before.

**9. Files modified:**
- `android/app/src/main/res/{mipmap-*,drawable*,values/ic_launcher_background.xml}`;
- `public/branding/`, `index.html`;
- `src/features/{landing/WelcomePage,home/HomePage}.tsx`;
- `scripts/gen-brand.mts`, `site/brand/art.test.ts`;
- decision #81, CLAUDE.md, this tracker.

**10. Database and security changes:** none.

**11. Performance observations:** the favicon and symbol are under 5 KB each.

**12. Next three tasks**
1. **Owner:** install the next APK and check the icon and splash on your phone.
2. **Owner (optional):** your own high-resolution art can replace any brand file. Re-run `npm run gen:brand` only for the
   drawn ones.
3. **Phase 4, multiplayer:** a co-op boss on the room server.

## Session 1 Dec 2026: the website redesign and the brand set

**1. Current phase:** the owner's website redesign (decision #80). The owner approved it, and it was merged and
published on 2 Dec 2026 (`b9334e3`); release run: tests, pages and android all passed.

**2. Implemented this session:**
- **The website, rebuilt** in a night-sky fantasy style.
  - Navigation: see-through at the top, blurred after scrolling, with a phone menu.
  - The hero: "Learn. Explore. Level up." with a live 3D night island, four of the game's heroes (one in a hijab),
    the pet, a crystal, books and sparks.
  - Five real numbers that count up once.
  - Six feature cards, the six places, a gameplay gallery (keyboard too), and four subject panels with the question
    demo.
  - Progression: an example XP bar, the real titles and arena titles, and the 3D pet demo.
  - Community: live and coming-soon features. Safety for children.
  - Play anywhere: a laptop and a sideways phone, the APK steps and the QR code.
  - A final call to action, and a footer.
  - English and Malay.
- **The brand set** (`site/brand/art.ts`, then `npm run gen:brand`), 28 SVGs and 3 PNGs in `site/public/branding/`:
  - the full logo, the wordmark, the symbol, and one-colour versions for dark and light backgrounds;
  - the app icon (SVG and 512 px) and the favicon (SVG, 32 px and 180 px);
  - 10 icons and 5 gems;
  - the mascot in 5 moods.
- **13 real gameplay screenshots** (`tests/e2e/site-shots.spec.ts`), the hero still, and the 1200 × 630 sharing image
  (`scripts/site-images.mjs`).

**3. Tested and passed:**
- **Unit tests:** 685 passed, 1 skipped. New: the counter (including scrolling away mid-count), the gallery, the
  navigation, and the brand drawings (valid SVG, and the files match the source).
- **`npm run check:pages`** on the full Pages build:
  - the real Play, APK and Privacy links;
  - in-page links that land;
  - the language switch and the demo answer;
  - every picture loading, and no missing files;
  - the still hero on phones, and phone swipes over 3D;
  - the phone menu;
  - no sideways scrolling at 320/360/768/1024/1440 in both languages;
  - then the game's own checks.
- **`npx playwright test --project site`:** the axe scan (WCAG 2.1 AA) at laptop and phone sizes in both languages,
  plus keyboard reach and visible focus.
- **Build:** type-check, the game's build, and the site's build.
- **Performance, measured** on a 4G-like network:
  - phone: 299 KB, LCP 2.2 s, CLS 0.023;
  - laptop: 847 KB, LCP 0.55 s, CLS 0.001.

**4. Implemented but not fully tested:**
- On real phones and GPUs: the hero's smoothness, and taps through the page.
- The sharing image as social apps show it.
- The live site serves the new page, sharing image, favicon, brand files, screenshots and hero model (checked after
  publishing). Not yet looked at on a real phone.

**5. Existing features modified:**
- the whole website (`site/`);
- the published-site check;
- the device screenshot project (the site shots tool);
- the browser test config (a `site` project);
- the README and CLAUDE.md.

**6. Bugs discovered:**
- The counter froze if the visitor scrolled away mid-count.
- The logo link's spoken name didn't contain its visible words (axe, WCAG 2.5.3).
- Site classes outside Tailwind's layers overrode `lg:hidden`.
- With software 3D, the published-site check timed out. Each first 3D scene takes about 30 s to set up there, and
  several 3D tabs at once starve each other.

**7. Bugs fixed:**
- The counter and the logo name: each has a test that failed first.
- The layering: the site classes moved into the components layer.
- The check now frees the first tab's 3D and uses stills for the width checks, and gives the two 3D-dependent steps
  90 s.

**8. Remaining blockers:** as before. Also: a Terms page and social accounts, before the footer can list them.

**9. Files modified:**
- **New:**
  - `site/{Nav,Footer,ui,useCountUp}.tsx/ts`, `site/brand/`, `site/three/NightIsland.tsx`;
  - `site/sections/{Hero,Stats,Features,Worlds,Gameplay,Learn,Progress,Community,FinalCta}.tsx`;
  - `site/public/{branding,shots}/`, `hero-night.jpg`, `og-image.jpg`;
  - `scripts/{gen-brand.mts,site-images.mjs}`, `tests/e2e/{site,site-shots}.spec.ts`.
- **Changed:** `site/{App,Hero3D,copy,links,site.css,index.html}`, the other sections, `vite.site.config.ts`,
  `scripts/check-pages.mjs`, `playwright.config.ts`, `package.json`, and the docs.
- **Removed:** `HowItWorks`, `Islands` and `Section`, and `hero.webp`.

**10. Database and security changes:** none. Only read-only counts were run on the live database, to check the numbers.

**11. Performance observations:**
- The 3D hero is laptop and tablet only, at 30 frames a second.
- three.js (245 KB gzipped) loads only when a 3D scene is near the screen.
- The screenshots are lazy JPEGs (about 1.2 MB in all, mostly below the first screen).

**12. Next three tasks**
1. **Owner:** look at https://syedfaris04.github.io/eduventure/ on a phone and a laptop, and share the link to check the
   sharing image.
2. **Owner (optional):** generate high-resolution art to replace the SVG mascot, icons and logo, file by file.
3. **The brand in the game:** the app icon (needs a new APK), favicon and logo. This is the second project the owner
   agreed to do later.

## Session 30 Nov 2026, part 6: Customise controls (PUBG-style layout)

**1. Current phase:** the owner's request to let players place their own controls (branch `controls-layout`,
decision #79, spec `docs/superpowers/specs/2026-11-30-controls-layout-design.md`).

**2. Implemented this session:**
- **Settings → Customise controls:**
  - Drag the joystick, action button, emote button, map, Home, Settings and pet buttons anywhere on screen (or use
    the arrow keys).
  - Each has size (50–150%) and transparency (0–70%) sliders.
  - Reset to default, Cancel and Save. The world pauses while editing, and Android's back button cancels.
- **Saved on this device,** as shares of the screen. A player who never opens the editor sees the old layout.
- **Sensitivity:** joystick sensitivity (75–200%) and camera turning speed (50–200%) in Settings.
- **The walking tip** says "on the joystick" once the joystick has moved. No tips show while editing.

**3. Tested and passed:**
- **Unit tests:** 675 passed, 1 skipped (19 new):
  - the saved layout (limits, junk, storage);
  - the editor (outlines, drag within the screen, arrow keys, size, transparency, Save, Cancel, Reset, focus);
  - joystick sensitivity and a moved joystick;
  - the action and emote buttons while editing, and the emote list opening towards the middle;
  - the Settings entries, the back button, and the tips.
- **Browser:** `landscape.spec.ts`, "every world panel fits a sideways phone" (740 × 360): the editor fits, and a
  dragged joystick and map are in the same places after Save and a reload.
- **Browser:** `world.spec.ts`, both tests: the first quest, and the phone controls fitting.
  - The first-quest test needed more than its 4-minute limit on this PC (the end of the test was already on screen
    when time ran out).
  - Its limit is now 8 minutes, and the landscape test's is now 10.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:**
- On a real phone: dragging with a thumb, and the turning speed with a two-finger twist.
- Phones narrower than 640 px: the beginner tip can touch the hero card (it could before too).

**5. Existing features modified:**
- the joystick, action button, map, emote button, and the Home, Settings and pet buttons;
- Settings;
- the camera gestures;
- the beginner tips, which now sit left of the emote button.

**6. Bugs discovered:** the emote button's new place beside Home (part 5) was under the beginner tip box.

**7. Bugs fixed:** the tip box moved left of the emote button and is a little narrower.

**8. Remaining blockers:** as in part 5.

**9. Files modified:**
- **New:** `src/features/world/{controls.ts,ControlsEditor.tsx}` and their tests.
- **Changed:**
  - `TouchControls`, `Minimap`, `WorldPage`, `WorldSettings`, `EmoteBar`, `CoachTips`;
  - `World3D`, the game store, `backButton`;
  - the 7 locales;
  - `landscape.spec.ts`;
  - decisions #79, this tracker.

**10. Database and security changes:** none. The layout lives in the browser's storage, and stored values are
checked and clamped when loaded.

**11. Performance observations:** none expected; only the moved controls get inline positions.

**12. Next three tasks**
1. **Owner's phone:** try Customise controls with a thumb, two players on the same island, and the weather.
2. **Phase 4, multiplayer:** a co-op boss on the room server.
3. **Duel answers towards topic mastery,** if the economy allows.

## Session 30 Nov 2026, part 5: the multiplayer room server goes live

**1. Current phase:** Phase 4, multiplayer. The room server was deployed (branch `rooms-live`, docs only).

**2. Implemented this session:**
- The owner signed in with `wrangler login`, chose the workers.dev subdomain `eduventure-game`, and deployed
  `server/rooms` to `wss://eduventure-rooms.eduventure-game.workers.dev` with the publishable key as its secret.
- The address is the GitHub Actions variable `VITE_ROOMS_URL` and is in `.env.local`. The README explains how to
  redeploy.

**3. Tested and passed:**
- `node server/rooms/smoke.mjs wss://eduventure-rooms.eduventure-game.workers.dev`: two guests joined a room, saw each
  other and saw a move (`smoke ok`). `/health` answers 200.
- Release run 46349659476 passed all three jobs: tests, pages and android. The android job passed on a re-run; the
  first try failed while building the APK, and its log wasn't readable without signing in to GitHub.
- The hosted game's `WorldPage` chunk contains the room server address.

**4. Implemented but not fully tested:** two real players on two devices on the same island (NEEDS VERIFICATION).
The two-player browser test (`npm run test:e2e:mp`) still runs against a local server.

**5. Existing features modified:** none. Multiplayer turns on for the hosted game and the app because the address is
now set.

**6. Bugs discovered:**
- The owner found that on phones the map covered the emote (smile) button. Both used the same spot on the right, and
  no test saw it because the button only shows while connected to a room server.
- The two-player test timed out on a freshly started dev server: Home and the 3D world take over 20 s to compile
  the first time.

**7. Bugs fixed** (branch `emote-overlap`):
- The emote button now sits beside Home in the top row. `multiplayer.spec.ts` checks that it overlaps neither the
  map nor the Home, Settings or pet buttons, at 740 × 360 and 1280 × 720: it failed before the fix and passed after.
- The test helpers wait up to 60 s for Home and the world to load.
- On this PC, the two-player test also stalled twice on the second player's hero creator, with both pages drawing 3D
  in software. One full run passed.

**8. Remaining blockers:** these still need the owner:
- their phone;
- a privacy address and a lawyer;
- SMTP;
- approval to clear the test accounts.

The Cloudflare blocker is gone.

**9. Files modified:** `README.md` (the live address and how to redeploy), this tracker.

**10. Database and security changes:**
- No migrations.
- The room server holds only the public publishable key. Cloudflare sign-in stays on the owner's PC (`wrangler
  login`), and no token is in the repository.

**11. Performance observations:**
- One SQLite Durable Object per island room, hibernating when idle, on Cloudflare's free plan.
- Usage is worth checking in the Cloudflare dashboard once real players arrive.

**12. Next three tasks**
1. **Owner:** two accounts on two devices on the same island; also weather on Normal, the joystick, and a duel
   between two phones.
2. **Phase 4, multiplayer:** a co-op boss on the room server.
3. **Duel answers towards topic mastery,** and a daily first-arena-win bonus, if the economy allows.

## Session 30 Nov 2026, part 4: friends, chat, duels, the arena, titles and a leaderboard

**1. Current phase:** the owner's new list, its last items (branch `friends`). The production-buildings release
(`island-production`) was pushed earlier this session.

**2. Implemented this session** (decisions #77, #78)
- **Friends:**
  - added by a code shared in person (no search, no strangers);
  - requests, a list showing who is online, and unread messages;
  - removing a friend; a Friends button on Home with a badge.
- **Friend chat** follows the camp board's rules:
  - 13 and over type filtered text; under-13s, and anyone writing to them, use 28 ready-made phrases;
  - a new parent switch for friend chat;
  - reporting a message hides it and keeps its text for moderators, shown on the reports page.
- **Duels:**
  - 3 lives each, the same question for both, and the first right answer takes a life;
  - 20 seconds a round, and the answer is shown after each round;
  - a friend can be challenged from Friends; a challenge pops up on Home, Friends, the Arena or in the world.
- **The Arena:** matches two real players waiting, of the same age group and a similar rating. With nobody there it
  says so; it never makes up opponents.
- **Rank titles** from an Elo rating: Common, Intermediate, Advanced, Expert, Master and Legend.
- **A weekly leaderboard** (Monday, Malaysia time) of the top 20 with their titles, and an empty state.

**3. Tested and passed**
- **Server:** on the live project, 34 passed:
  - `tests/rls/friends.test.ts` (6, new): who may have friends, codes, requests, typed versus phrase chat, the filter,
    the parent switch, reports, no direct table access, removing;
  - `tests/rls/duels.test.ts` (5, new): the same hidden question, lock-out after a wrong answer, only the player beaten
    to a right answer loses a life, leaving gives the other the win, arena matching with no made-up opponent, the
    rating, the leaderboard, titles, a stranger's level kept private;
  - `board`, `multiplayer` and `parents` again (23), since `my_children` and `open_reports` were re-created.
- **Unit tests:** 656 passed, 1 skipped. New:
  - the Friends page and chat;
  - the duel page and Arena;
  - rank titles against the migration;
  - the parent switch.
- **Browser tests:**
  - `phone-fit.spec.ts` at 740 × 360, 640 × 300 and 844 × 390: Friends, the chat, the Arena with a full
    leaderboard, and a duel round;
  - `a11y.spec.ts`: Friends and the Arena.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:**
- a live duel between two browsers (the full flow is tested on the server, and each screen with stand-ins);
- challenge pop-ups arriving in the 3D world.

**5. Existing features modified:**
- Home (Friends and Arena buttons, invitations);
- the world (presence, invitations);
- the parents page (a friend-chat switch);
- the moderators' reports (show the reported text);
- the question card (an `answered` option for duels).

**6. Bugs discovered:**
- The chat crashed in Chrome: its scroll effect returned what `scrollIntoView` gives back, and newer Chrome returns a
  promise. Found by the phone-fit test.
- The leaderboard's date was too faint to read (the accessibility check).

**7. Bugs fixed:** both. A unit test now makes `scrollIntoView` return a promise. Other faint text on the new screens
was raised too.

**8. Remaining blockers:** as before. These need the owner:
- their phone;
- a Cloudflare token for multiplayer;
- a privacy address and a lawyer;
- SMTP;
- approval to clear the test accounts.

**9. Files modified:**
- **New:**
  - `supabase/migrations/20261130140000_friends.sql`, `20261130150000_duels.sql`;
  - `src/features/friends/*`, `src/features/duels/*`;
  - `tests/rls/{friends,duels}.test.ts`.
- **Changed:**
  - App routes (`/friends`, `/arena`, `/duel/:id`), Home, the lobby, WorldPage;
  - ParentPage, PlayerReports, QuestionCard;
  - the 7 locales;
  - the phone-fit and accessibility tests;
  - decisions #77 and #78, this tracker.

**10. Database and security changes (pushed):**
- **Friends:** `friend_codes`, `friend_requests`, `friendships`, `friend_messages` and `player_presence`.
- **Duels:** `duels`, `duel_rounds`, `arena_ratings` and `arena_weeks`.
- **Access:** no direct access to any of them; functions only, and internal helpers aren't callable.
- **Changed tables:** `guardianships.friend_chat`, `player_reports.evidence`.
- **Re-created:** `my_children`, `open_reports`.
- **Security advisors:** only the expected warnings. Game functions are callable by signed-in players, guest
  sign-in is on, and leaked-password protection is a dashboard setting.

**11. Performance observations:**
- Polling: the friend list every 20 s, an open chat every 4 s, invitations every 5 s, and a duel about once a second.
- That's fine for today's numbers; Supabase Realtime is the upgrade path.

**12. Next three tasks**
1. **Owner's phone:** weather on Normal, the joystick, a duel between two phones.
2. **Duel answers towards topic mastery,** and a daily first-arena-win bonus, if the economy allows.
3. **Phase 4, multiplayer:** the room server, once the owner provides the Cloudflare token.

## Session 30 Nov 2026, part 3: production buildings on My island

**1. Current phase:** the owner's new list (branch `island-production`). The quick-fixes release (`feel-fixes`)
passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #76)
- **Four production buildings on My island,** one plot in each sand corner:
  - a lumber camp (wood), a stone quarry (stone), a herb garden (herbs) and a gold mine (gold);
  - bought with gold, upgraded through five levels, producing every hour up to a storage cap, then stopping until
    collected;
  - a "ready" bubble from a quarter full;
  - in the level-up list of unlocks;
  - shown read-only to visitors.

**3. Tested and passed**
- **Server:** on the live project, 17 passed:
  - `tests/rls/production.test.ts` (new): the catalogue, buying once at the right level, refusals, no direct writes,
    and the production sum;
  - `tests/rls/visits.test.ts`: the visit now lists the owner's buildings;
  - `tests/rls/unlocks.test.ts`: the server list matches the client's, buildings included.
- **Unit tests:** 633 passed, 1 skipped. New:
  - the catalogue matches the migration;
  - the plots sit outside the build area, block their own tiles, can be reached, and walking up offers them;
  - the models fit their plot and grow each level;
  - the panel: build, locked, collect, full, refused, upgrade cost, visiting;
  - Android back closes the panel.
- **Browser tests:** `landscape.spec.ts` (the panel fits 740 × 360), `island.spec.ts`, `visits.spec.ts`.
- **Build:** type-check and production build.
- **Seen in a browser:** every building at levels 1 and 5, the empty plot, the bubbles.

**4. Implemented but not fully tested:**
- collecting after real time has passed (the sum is tested on the server, and the panel's count-up in unit tests);
- a full upgrade on the live project (needs gold and materials a test guest doesn't have; the refusals are tested).

**5. Existing features modified:**
- the My island map (its four sand corners);
- the level-up unlock list;
- `visit_island` (adds the buildings);
- the world's gold button, Android back and the world pause;
- the dev world page (`?plots=`).

**6. Bugs discovered:** none.

**7. Bugs fixed:** none.

**8. Remaining blockers:** as before. These need the owner:
- their phone;
- a Cloudflare token for multiplayer;
- a privacy address and a lawyer;
- SMTP;
- approval to clear the test accounts.

**9. Files modified:**
- **New:**
  - `supabase/migrations/20261130120000_island_production.sql`, `20261130120001_production_unlocks_visits.sql`;
  - `src/game/buildings.ts`, `src/features/production/*`;
  - `src/world3d/ProductionBuildings.tsx`, `src/world3d/props/productionModels.ts`;
  - their tests, `tests/rls/production.test.ts`.
- **Changed:** the map, sim, store, unlocks, back button, GameCanvas, World3D, WorldLab, TouchControls, WorldPage, the
  7 locales, the landscape and visits tests, decision #76, the economy review and this tracker.

**10. Database and security changes (pushed):**
- **New tables:** `production_buildings`, `production_levels` and `player_buildings`, readable only (own rows);
- **New functions:** `my_buildings`, `buy_building`, `upgrade_building`, `collect_building` and
  `production_pending`, plus two internal ones the client can't call;
- **Changed:** a new `level_unlocks` kind, and `visit_island` re-created.

**11. Performance observations:** each building is 10–40 small meshes; four at most, on My island only.

**12. Next three tasks**
1. **Friends:** add by code, filtered chat by age band, and challenges.
2. **Duels:** the same question for both players; the first right answer takes a life.
3. **An arena with a rating,** rank titles (Common to Legend) and a weekly leaderboard.

## Session 30 Nov 2026, part 2: weather, the cutscene, moving and music

**1. Current phase:** the owner's new list (branch `feel-fixes`). This slice is the quick fixes. Next come island
production buildings, friends and chat, duels with an arena and a weekly season, and rank titles with a leaderboard.

**2. Implemented this session** (decisions #73–#75)
- **Weather** on every island: rain, snow, mist, petals, leaves and sparks, on a shared clock.
- **A more dramatic defeat cutscene:** a power-up, a slash arc, a hit-stop, a camera punch, a pillar of light,
  shockwaves, a VICTORY slam with a sunburst, confetti, and a "Flawless!" or streak tag.
- **A floating joystick** that appears where the thumb lands in the bottom-left corner.
- **Settings → Moving:** the joystick or tapping, one at a time.
- **Music stops while the game is minimised** or hidden, and comes back on return.

**3. Tested and passed**
- **Unit tests:** 618 passed, 1 skipped. New:
  - weather spells, particle counts per setting, the falling box;
  - the cutscene beats;
  - the overlay's tags;
  - the floating joystick (two fingers, hidden mid-press) and the move setting;
  - audio pausing when hidden and on the app's pause.
- **Browser tests:** `landscape.spec.ts`, `phone-fit.spec.ts` and `world.spec.ts` (9 tests, including a full
  battle with the cutscene). Three checks were updated for the floating joystick and the new tip.
- **Build:** type-check and production build.
- **Seen in a browser** (software WebGL): every weather, the cutscene's 3D beats frozen at set moments, and the
  overlay.

**4. Implemented but not fully tested:**
- weather's frame cost on a real phone;
- the app's pause and resume on a real Android device (unit-tested with stand-ins).

**5. Existing features modified:**
- the joystick;
- tapping the ground (only in "Tap to move" on touch screens);
- the first coach tip's touch text, in 7 languages;
- the cutscene's timing (2.6 s to 3 s; the monster now goes 140 ms after the blow);
- the dev world page now shows the cutscene overlay.

**6. Bugs discovered:** music kept playing after the game was minimised on a phone (reported by the owner).

**7. Bugs fixed:** that one.

**8. Remaining blockers:** as before. These need the owner:
- their phone;
- a Cloudflare token for multiplayer;
- a privacy address and a lawyer;
- SMTP;
- approval to clear the test accounts.

**9. Files modified:**
- **New:** `src/world3d/{weather,WeatherFx}.ts(x)`, `src/features/world/moveMode.ts`.
- **Changed:**
  - `src/world3d/{finisher,DefeatBurst,World3D,WorldLab}.ts(x)`;
  - `src/features/battle/{FinisherOverlay,BattlePanel}.tsx`;
  - `src/features/world/{TouchControls,WorldSettings}.tsx`, `src/features/tutorial/CoachTips.tsx`;
  - `src/audio/{engine,sfx}.ts`, `src/app/native.ts`, `src/game/store.ts`, `src/styles/index.css`;
  - the 7 locales;
  - their tests, three browser tests, decisions #73–#75 and this tracker.

**10. Database and security changes:** none.

**11. Performance observations:**
- Weather draws up to 1,000 particles on High, a third on Normal, and none on Low.
- The cutscene adds about 50 small meshes while it plays.
- Neither has been measured on a phone.

**12. Next three tasks**
1. **Island production buildings:** a gold mine, lumber camp, stone quarry and herb garden, bought, upgraded and
   collected on the server.
2. **Friends:** add by code, filtered chat by age band, and challenges.
3. **Duels:** an arena with a rating, rank titles and a weekly leaderboard.

## Session 30 Nov 2026: missions, the economy review

**1. Current phase:** the brief's parts 11 and 12, missions and the reward economy (branch `economy-missions`,
merged). The treasure release passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #72)
- **A weekly story mission:** finish 3 story quests, counted on the server.
- **An economy review** from live numbers (`docs/ECONOMY-REVIEW-2026-11-30.md`): no inflation, no payments, farming
  closed, and no new currency. One step to watch: level 5 before chapter two's boss.

**3. Tested and passed**
- **Server:**
  - `tests/rls/missions.test.ts`, 6 passed: 3 weekly missions now, and a finished story quest counts towards the
    new one;
  - `tests/rls/story.test.ts`, 6 passed (`story_sync` was re-created).
- **Unit tests:** 597 passed, 1 skipped.
- **Phone fit:** 640 × 300, including the Journal's missions.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** nothing new.

**5. Existing features modified:** `story_sync` (bumps the mission), the mission kinds, mission text in 7 languages.
Also: Nori's everyday lines no longer say her shop "isn't open yet" (it has been open since Phase 4); she now points to
the shop on Home and introduces crafting at the camp workbench, in all 7 languages (the brief, part 13).

**6. Bugs discovered:** none.

**7. Bugs fixed:** none.

**8. Remaining blockers:** as before. These need the owner:
- their phone;
- a Cloudflare token for multiplayer;
- a privacy address and a lawyer;
- SMTP;
- approval to clear the test accounts.

**9. Files modified:**
- `supabase/migrations/20261130090000_story_missions.sql`, `tests/rls/missions.test.ts`, `src/i18n/locales/*`;
- `docs/ECONOMY-REVIEW-2026-11-30.md`, decision #72, this tracker.

**10. Database and security changes (pushed):** the mission kind `story_quest`, the `w_story_3` template, and
`story_sync` re-created.

**11. Performance observations:** none new.

**12. Next three tasks**
1. **Owner's phone:** frame rates on Low, Normal and High, and the new world features on a real device.
2. **Phase 4, multiplayer:** deploy the room server with the owner's Cloudflare token, then a co-op boss.
3. **Phase 7, public beta:** a privacy address, a lawyer's check, custom SMTP, and clearing the test accounts.

## Session 29 Nov 2026, part 13: Phase 3 (hidden treasure chests)

**1. Current phase:** the brief's part 13, the game world (branch `treasure`, merged). The polish and accessibility
releases passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #71)
- **Hidden treasure chests:** 15 in all, three per island; a one-time discovery reward, chests stay open, and a
  "Treasure Hunter" achievement.

**3. Tested and passed**
- **Server:** `tests/rls/treasure.test.ts`, 2 passed on the live project:
  - the reward is paid once;
  - a second try and a made-up chest are refused;
  - players can read their opened chests but not write them;
  - the achievement counts.
- **Unit tests:** 597 passed, 1 skipped:
  - the chests on the maps match the server's list, three per island;
  - every chest is reachable;
  - the sim offers a closed chest before the tree beside it;
  - the opener and its messages.
- **Browser tests:**
  - new `treasure.spec.ts`: the Greenhaven corner chest opens for +20 gold and +10 XP, then is no longer offered;
    the screenshot was checked by eye;
  - harvesting, and every world panel on a phone, still pass.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** chests on islands other than Greenhaven in the browser (the map test and the
server list cover their places).

**5. Existing features modified:**
- **Game:** the five island maps, the world sim (chest prompts), the game store.
- **World:** the Interact button, the 3D world, the canvas, the world page.
- **Achievements:** the achievement counts.

**6. Bugs discovered:** none in the game. The canvas test needed the new data hook stood in.

**7. Bugs fixed:** that.

**8. Remaining blockers:** as before.

**9. Files modified**
- **New:**
  - `supabase/migrations/20261129210000_treasure.sql`;
  - `src/features/treasure/*`, `src/world3d/TreasureChests.tsx`, `src/game/treasure.test.ts`;
  - `tests/rls/treasure.test.ts`, `tests/e2e/treasure.spec.ts`.
- **Changed:**
  - `src/game/{sim,store,map}.ts`, the five maps;
  - `src/world3d/{World3D,world3d.test}.tsx`, `src/features/world/{GameCanvas,WorldPage,TouchControls}.tsx`;
  - `src/features/journal/*`, `src/i18n/locales/*`, `playwright.config.ts`.
- **Docs:** decision #71, the audit, this tracker.

**10. Database and security changes (pushed):**
- **Tables:** `treasure_chests` (content) and `player_chests` (own rows, read-only).
- **Functions:** `open_chest`; the Treasure Hunter achievement.

**11. Performance observations:** three small chest groups per island, with one twinkle each.

**12. Next three tasks**
1. **Owner's phone:** frame rates and a look at the new world features on a real device.
2. **Phase 4, multiplayer:** deploy the room server (the owner's Cloudflare token), then a co-op boss.
3. **Phase 7, public beta:** a privacy contact address, a lawyer's check, custom SMTP, and clearing the test accounts.

## Session 29 Nov 2026, part 12: Phase 6 (accessibility, bundle sizes)

**1. Current phase:** Phase 6 of the improvement roadmap, security and performance (branch `a11y`, merged).

**2. Implemented this session** (decision #70)
- **Accessibility test:** axe runs on every main page and the world HUD.
- **Link colour:** fixed to pass contrast.

**3. Tested and passed**
- **Accessibility:** the new test passes, with no serious or critical WCAG 2.1 A or AA problems on:
  - welcome, login, sign-up, explore and privacy;
  - home, library, my learning, journal, academy, hall, shop, pet and academic settings;
  - the world's HUD.
- **Unit tests:** 592 passed, 1 skipped.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** a real screen reader on a phone; keyboard-only play through a quest.

**5. Existing features modified:** the link-blue colour token (links, focus outlines and blue icons are darker).

**6. Bugs discovered:** the link blue failed contrast (about 2.7:1) on four pages.

**7. Bugs fixed:** that one.

**8. Remaining blockers:** as before.

**9. Files modified:** `src/styles/index.css`, `tests/e2e/a11y.spec.ts` (new), `playwright.config.ts`,
`package.json` and `package-lock.json` (`@axe-core/playwright` 4.14.0, test only; `npm audit`: 0), decision #70,
this tracker.

**10. Database and security changes:** none.

**11. Performance observations (production build, gzipped):**
- **First load:** about 110 KB of app code plus 55 KB for Supabase.
- **On demand:** the 3D engine (about 239 KB) loads only for the world, and the code editor (about 216 KB) only in
  lessons.
- **Not measured:** frame rates on a real low-end phone (needs the owner's phone).

**12. Next three tasks**
1. **Owner's phone:** frame rates in the world on Low, Normal and High, and the new tips, crystal and pet motion seen
   on a real device.
2. **Phase 4, multiplayer:** deploy the room server (the owner's Cloudflare token), then a co-op boss.
3. **Phase 7, public beta:** a contact address for privacy requests, a lawyer's check, custom SMTP, and clearing the
   test accounts from the live database.

## Session 29 Nov 2026, part 11: Phase 5 (code lessons on phones, battle feedback)

**1. Current phase:** Phase 5 of the improvement roadmap, polish (branch `phone-lessons`, merged). The chapters
release passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #69)
- **Code lessons fit a sideways phone:** editor on the left, output and buttons on the right, no page scroll.
- **Battle feedback:** damage numbers float off the monster or you, and a growing combo pulses.

**3. Tested and passed**
- **Unit tests:** 592 passed, 1 skipped (new: right and wrong answers pop the right number in the right place).
- **Browser tests:**
  - a whole Python lesson at 740 × 360, every step;
  - phone fit at 740 × 360, 640 × 300 and 844 × 390, with a code lesson added;
  - the desktop Python and C++ lessons;
  - the English Hall lesson;
  - the battle buttons for every question type at 740 × 360 and 667 × 320;
  - the first-quest world test.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** the damage animation seen by eye.

**5. Existing features modified:**
- **Lessons:** the lesson player's layout, the code editor, the terminal.
- **Battles:** the battle panel's header.
- **Tests:** the shared test helper (misses multi-select and ordering questions too), the academy and phone-fit
  tests.

**6. Bugs discovered**
- **Code lessons on phones:** they were 432 px tall on a 360 px phone.
- **Damage pop:** my first version broke when an answer came back without its state (seen only with a test's stand-in
  server answer), and is now robust.
- **Flaky world test:** it failed when the server served no question type its helper could answer wrongly.

**7. Bugs fixed:** all three.

**8. Remaining blockers:** as before.

**9. Files modified**
- **Code:**
  - `src/features/academy/{LessonPlayer,CodeEditor,Terminal}.tsx`;
  - `src/features/battle/BattlePanel.tsx` (and a new feedback test);
  - `src/styles/index.css`.
- **Tests:** `tests/e2e/{academy,phone-fit}.spec.ts`, `tests/e2e/helpers.ts`.
- **Docs:** decision #69, the audit, this tracker.

**10. Database and security changes:** none.

**11. Performance observations:** none new.

**12. Next three tasks**
1. **Phase 6, accessibility:** keyboard paths through the world panels, screen-reader names, colour contrast.
2. **Phase 6, performance:** a measured run on a low-end Android phone (needs the owner's phone) and a check of the
   main bundle sizes.
3. **Phase 4, multiplayer:** a co-op boss once the room server is deployed (needs the owner's Cloudflare account).

## Session 29 Nov 2026, part 10: Phase 2 (chapters three to five)

**1. Current phase:** Phase 2 of the improvement roadmap, learning quests on each island: done (branch
`story-ch3-5`, merged). The visits release passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #68)
- **Chapters three to five:** Sifu Mei (the Mathematics Mountains), Dr. Arjun (Technology City) and Tok Pujangga
  (the Language Kingdom); 15 quests, three boss titles, and the voyage home that ends the story. Text in all 7
  languages.

**3. Tested and passed**
- **Server:** `tests/rls/story.test.ts`, 6 passed on the live project. New checks: chapters three to five follow in
  order, each ends with a voyage, and the last sails home.
- **Unit tests:** 590 passed, 1 skipped:
  - all five chapters match the migrations;
  - every quest has its text;
  - the map checks, with the three new NPCs placed.
- **Browser tests:** `story.spec.ts`, 4 passed. Each chapter NPC stands by its jetty path, tells their part, and the
  talk reaches the server (chapter state stood in).
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** one player playing from chapter one to the end in the browser (it needs all
five bosses).

**5. Existing features modified:** three island maps (an NPC each), the NPC list.

**6. Bugs discovered:** none in the game. I wrote Dr. Arjun's Chinese name as a woman's name (阿珍) and corrected it
to 阿俊.

**7. Bugs fixed:** that.

**8. Remaining blockers:** as before.

**9. Files modified**
- **New:** `supabase/migrations/20261129200000_story_chapters_3_5.sql`.
- **Changed:**
  - `src/features/story/chapters.ts`, `src/game/{map,npcs}.ts`,
    `src/game/maps/{mathematics_mountains,technology_city,language_kingdom}.ts`;
  - `src/i18n/locales/*`, `tests/rls/story.test.ts`, `tests/e2e/story.spec.ts`.
- **Docs:** decision #68, the audit, this tracker.

**10. Database and security changes:** chapter rows only (pushed).

**11. Performance observations:** none new.

**12. Next three tasks**
1. **Phase 5, polish:** code lessons that fit a phone without scrolling; battle feedback (damage numbers, combo
   flashes).
2. **Phase 6, security and performance:** an accessibility pass (keyboard, screen reader, contrast) and a measured
   run on a low-end Android phone (needs the owner's phone).
3. **Phase 4, multiplayer:** a co-op boss once the room server is deployed (needs the owner's Cloudflare account).

## Session 29 Nov 2026, part 9: Phase 3 (island visits)

**1. Current phase:** Phase 3 of the improvement roadmap, RPG progression (branch `island-visits`, merged). The
museum release passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #67)
- **Island visits by code:**
  - the owner opens visits ("Visitors" beside Build on My island), shares a 6-character code and sees a visitor
    board;
  - visitors enter the code at Pak Hamid's jetty, sail over, look around read-only and leave one ready-made
    compliment a day;
  - the multiplayer visibility rules and blocks apply.

**3. Tested and passed**
- **Server:** `tests/rls/visits.test.ts`, 5 passed on the live project:
  - closed by default, and the code format;
  - visiting once open;
  - one compliment a day, ready-made only, not on your own island;
  - counts without names;
  - a child without a linked parent can't open or visit;
  - a block closes the island;
  - no direct table access.
  The security advisors found no issues.
- **Unit tests:** 590 passed, 1 skipped (the visitors panel, visiting by code, the visit banner).
- **Browser tests:**
  - new `visits.spec.ts`: two players in two browsers. The owner opens visits; the visitor sails over by code,
    can't build, and compliments; the owner's board shows it.
  - island building, and every world panel on a 740 × 360 phone, pass.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** the Visitors panel on a phone held sideways (it sits in the house modal,
which may scroll inside itself).

**5. Existing features modified:**
- **World:** the jetty (a "Visit a friend's island" row; sailing anywhere ends a visit), the world page (visit
  banner, no build tools while visiting).
- **Island:** the build panel (the Visitors button), the island items in the 3D canvas, the place store.

**6. Bugs discovered:** the jetty list overflowed a 740 × 360 phone by 3 px with the new row.

**7. Bugs fixed:** the row sits on one line on phones.

**8. Remaining blockers:** as before.

**9. Files modified**
- **New:** `src/features/visits/*`, `supabase/migrations/20261129190000_island_visits.sql`,
  `tests/rls/visits.test.ts`, `tests/e2e/visits.spec.ts`.
- **Changed:**
  - `src/features/world/{WorldPage,GameCanvas,JettyPanel}.tsx`, `src/features/island/BuildPanel.tsx`;
  - `src/game/placeStore.ts`, `src/i18n/locales/*`, `playwright.config.ts`.
- **Docs:** decision #67, the audit, this tracker.

**10. Database and security changes (pushed):**
- **Tables:** `island_visit_settings` and `island_compliments`, closed to direct access.
- **Functions:** `island_code`, `set_island_visits`, `visit_island`, `compliment_island`, `my_island_compliments`;
  `visit_refusal` and `island_visit_owner` are internal.

**11. Performance observations:** a visit loads the owner's items once.

**12. Next three tasks**
1. **The other three island chapters** (the Mathematics Mountains first): more story, the same system.
2. **Phase 5, polish:** code lessons that fit a phone without scrolling, battle feedback (damage numbers, combo
   flashes).
3. **Phase 4, multiplayer:** a co-op boss once the room server is deployed (needs the owner's Cloudflare account).

## Session 29 Nov 2026, part 8: Phase 3 (the Knowledge Museum)

**1. Current phase:** Phase 3 of the improvement roadmap, RPG progression (branch `museum`, merged). The pet release
passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #66)
- **The Knowledge Museum:** four exhibits on My island, each earned by a new field achievement (5 topics at
  Improving), free and placed once.

**3. Tested and passed**
- **Server:** `tests/rls/trophies.test.ts` passed on the live project, with the four exhibits and their milestones,
  an exhibit refused before its milestone, and the milestone in achievements. `tests/rls/achievements.test.ts`
  passed (3), and counting every achievement took under 2 seconds.
- **Unit tests:** 587 passed, 1 skipped:
  - the build panel's museum lock;
  - the new error messages;
  - the achievement list read from both migrations;
  - a model and a name for every exhibit.
- **Browser tests:** island building, and phone fit at 740 × 360 (the Journal with 23 achievements).
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** placing an exhibit after earning its milestone (the server path is the same
as trophies, which is tested; a test player can't reach five Improving topics quickly).

**5. Existing features modified:**
- **Server functions:** `achievement_progress` (four more counts), `place_island_item` (exhibit checks); the island
  catalogue (`museum` category, `achievement` column).
- **Island:** the generator, the build panel.
- **Achievements:** the achievement list; the "already placed" message is now about any once-only piece.

**6. Bugs discovered:** the first push of the migration failed (a subquery read as a set of arrays). Nothing was
applied; fixed and pushed.

**7. Bugs fixed:** that one.

**8. Remaining blockers:** as before.

**9. Files modified**
- **New:** `supabase/migrations/20261129180000_museum.sql`, `20261129180001_island_items.sql` (generated).
- **Changed:**
  - `content/island-items.json`, `scripts/gen-island-items.mjs`;
  - `src/features/island/*`, `src/features/journal/{achievements,journal.test}.ts(x)`;
  - `src/world3d/props/islandProps.ts`, `src/i18n/locales/*`;
  - `tests/rls/{trophies,achievements}.test.ts`, `tests/e2e/phone-fit.spec.ts`.
- **Docs:** decision #66, the audit, this tracker.

**10. Database and security changes (pushed):** four achievements, `field_topics_improving` (internal), the
catalogue column and category, and both functions. No new grants.

**11. Performance observations:** `my_achievements` under 2 seconds in the live test.

**12. Next three tasks**
1. **Island visits** with a privacy design: owner opt-in, a code to share, predefined compliments, nobody can change
   another player's island, and rules for under 13s.
2. **The other three island chapters** (the Mathematics Mountains first).
3. **Phase 5, polish:** code lessons that fit a phone, battle feedback.

## Session 29 Nov 2026, part 7: Phase 3 (the pet)

**1. Current phase:** Phase 3 of the improvement roadmap, RPG progression (branch `pet-life`, merged). The boss
trophies release passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #65)
- **The pet's personality:** its lines when you play, and how it idles in the world.
- **The pet page:** a Play button and a Memories panel.
- **Learning hints in battle** from the young stage: how to approach the question, never the answer.
- **The evolution moment:** glow, flash, reveal, plus achievements on the pet page.

**3. Tested and passed**
- **Unit tests:** 586 passed, 1 skipped:
  - the personality is stable, and all five turn up across the real species and names;
  - hints by format and subject, with every text present;
  - play and memories on the pet page;
  - the evolution moment, including the adult form;
  - idle motion, each personality different and gentle.
- **Browser tests:**
  - the pet test;
  - phone fit (your 694 × 296 phone with a hatched pet, and 740 × 360);
  - landscape: every world panel, and the battle at 740 × 360 and 667 × 320 with a young pet's hint opened.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** the idle motions and the evolution animation seen by eye (tests check
values and phases, not the look); a real evolution in the browser (needs 100 pet points).

**5. Existing features modified:**
- **Pet:** the pet page, the pet's data query (hatched and evolved dates), the pet following the hero.
- **Battles:** the battle helper row (now takes extra helpers).
- **Tests:** the landscape test.

**6. Bugs discovered:** my text script overwrote three existing pet keys (`pet.souvenirs`, `pet.hatched`,
`pet.fullyGrown`) in all 7 languages.

**7. Bugs fixed:** all three restored from git, with the new lines under new keys, checked for every language. The
earlier keys added on the boss-trophy branch were checked too: no clashes.

**8. Remaining blockers:** as before.

**9. Files modified**
- **New:**
  - `src/features/pet/{personality,PetHint,EvolutionScene}.tsx?` and their tests;
  - `src/world3d/pet/idle(.test).ts`.
- **Changed:**
  - `src/features/pet/{PetPage,petRules,usePet}.ts(x)`, `src/features/battle/{HelperBar,BattlePanel}.tsx`;
  - `src/world3d/pet/PetFollower.tsx`, `src/styles/index.css`, `src/i18n/locales/*`;
  - `tests/e2e/landscape.spec.ts`.
- **Docs:** decision #65, the audit, this tracker.

**10. Database and security changes:** none.

**11. Performance observations:** the idle motion is a few sines per frame for one pet; no measurement needed.

**12. Next three tasks**
1. **My island museum:** trophies and achievements on display, and visits (brief, part 9).
2. **The other three island chapters** (the Mathematics Mountains first).
3. **Phase 5, polish:** code lessons that fit a phone, battle feedback (damage numbers, combo flashes).

## Session 29 Nov 2026, part 6: Phase 3 (boss phases and trophies)

**1. Current phase:** Phase 3 of the improvement roadmap, RPG progression (branch `boss-rewards`, merged). The
achievements release passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #64)
- **Boss phases:** named Warm-up, Harder, Challenge and Final; round 3 serves matching, ordering and multi-select
  questions first.
- **Boss trophies:** five exclusive trophies for My island (new "Trophies" category). They're free, but each needs its
  boss beaten and stands once. The build panel shows "Beat <boss>" or "On your island", and the victory screen says
  where the trophy is.

**3. Tested and passed**
- **Server:** `tests/rls/trophies.test.ts`, 2 passed on the live project. The five trophies are in the catalogue
  for free; a trophy is refused before the win, placed free after it, refused a second time, and another boss's
  trophy is refused.
- **Live check:** round 3 served 40 of 40 special-format questions, against 0 of 40 in round 1.
- **Unit tests:** 575 passed, 1 skipped:
  - trophy locks in the build panel;
  - the new error messages;
  - a 3D model and a name in 7 languages for every trophy.
- **Browser tests:** island building and landscape (the boss panel) pass.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** the trophy models seen in the world (only checked in unit tests and the
build panel's thumbnails).

**5. Existing features modified:**
- **Server functions:** `place_island_item`, `pick_boss_question`; the island catalogue (a `boss` column and the
  Trophies category).
- **Island:** the island generator, the build panel.
- **Battles:** the boss panel's victory text.

**6. Bugs discovered:** none.

**7. Bugs fixed:** none.

**8. Remaining blockers:** as before.

**9. Files modified**
- **New:** `supabase/migrations/20261129170000_boss_rewards.sql`, `20261129170001_island_items.sql` (generated),
  `tests/rls/trophies.test.ts`.
- **Changed:**
  - `content/island-items.json`, `scripts/gen-island-items.mjs`;
  - `src/features/island/{BuildPanel,islandApi,rules}.ts(x)` and their tests;
  - `src/world3d/props/islandProps.ts`, `src/features/battle/BossPanel.tsx`, `src/i18n/locales/*`.
- **Docs:** decision #64, the audit, this tracker.

**10. Database and security changes (pushed):**
- **Catalogue:** the island catalogue's category check and `boss` column.
- **Functions:** `place_island_item` (trophy checks), `pick_boss_question` (round-3 order).
- **Advisors:** no new grants; they reported no issues at the last check (part 5).

**11. Performance observations:** none new.

**12. Next three tasks**
1. **Phase 3, pet:** personalities, play and learning hints (brief, part 7).
2. **The other three island chapters** (the Mathematics Mountains first).
3. **Phase 5, polish:** code lessons that fit a phone without scrolling, and an animation pass on battles (damage
   numbers, combo feedback).

## Session 29 Nov 2026, part 5: Phase 3 (achievements and journal)

**1. Current phase:** Phase 3 of the improvement roadmap, RPG progression (branch `achievements`, merged). Chapter
two was released: GitHub's tests, the website and the APK all passed.

**2. Implemented this session** (decision #63)
- **19 achievements** in six categories, counted by the server, earned once, celebrated once in the world and on
  Home.
- **The Adventure Journal** (`/journal`, linked from both Home layouts): story quests, missions and achievements.

**3. Tested and passed**
- **Server:** `tests/rls/achievements.test.ts`, 3 passed on the live project:
  - real progress for a new player;
  - "new" only the first time;
  - the first quest earns "First Adventure";
  - no writing achievements, and nobody else can read them.
  The security advisors found no issues.
- **Unit tests:** 573 passed, 1 skipped:
  - the list matches the migration;
  - every achievement has a name and a how-to;
  - the cards, and the unlock toast.
- **Browser tests:**
  - the world test sees "Achievement unlocked! First Adventure" after the first quest;
  - phone fit passes at every size, with the Journal's three tabs and every achievements page.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** the long achievements (100 monsters, all bosses, adult pet, mastered topics)
are counted by the same queries the server test runs, but no test reaches their goals.

**5. Existing features modified:**
- **Missions:** the missions panel (a columns option).
- **Story:** the story reward refresh.
- **Battles:** the battle refresh (achievements too).
- **Pages:** Home (both layouts), the world page, My learning (fit box height).
- **Tests:** the phone-fit test (a readable-size guard).

**6. Bugs discovered**
- **Quests tab:** the Journal's Quests tab collapsed to a tiny box on phones. The fit box had no height of its own,
  so a shrink fed back into itself; My learning had the same latent bug.
- **Missions tab:** the Journal's Missions tab shrank to 46% at 640 × 300.

**7. Bugs fixed:** both, with the new phone-fit guard (fails anything shrunk below half size) catching the second.

**8. Remaining blockers:** as before (privacy address, lawyer, SMTP, room server, clearing test accounts).

**9. Files modified**
- **New:** `src/features/journal/*`, `supabase/migrations/20261129160000_achievements.sql`,
  `tests/rls/achievements.test.ts`.
- **Changed:**
  - `src/features/{world/WorldPage,home/HomePage,home/HomeLobby,missions/MissionsPanel,story/QuestReward,story/QuestTracker,battle/BattlePanel,learning/LearningView}.tsx`;
  - `src/app/App.tsx`, `src/styles/index.css`, `src/i18n/locales/*`;
  - `tests/e2e/{phone-fit,world}.spec.ts`.
- **Docs:** decision #63, the audit, this tracker.

**10. Database and security changes (pushed):**
- **Tables:** `achievements` (content) and `player_achievements` (own rows, read-only to players).
- **Functions:** `achievement_progress` (internal) and `my_achievements` (`security definer`).

**11. Performance observations:** `my_achievements` runs one query per achievement on each refresh, after battles
and on Home. That's fine at today's numbers; if it ever shows up, cache it per player and run it only after
something countable changes.

**12. Next three tasks**
1. **Phase 3, bosses:** distinct boss phases and exclusive boss rewards.
2. **Phase 3, pet and island:** pet personalities and learning hints; a museum on My island for trophies and
   achievements.
3. **The other three island chapters,** like Science Island.

## Session 29 Nov 2026, part 4: Phase 2 (Science Island chapter)

**1. Current phase:** Phase 2 of the improvement roadmap, learning quests on each island (branch `story-ch2`, merged).
The mastery release passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #62)
- **Chapter two, "The Withering Forest":** Dr. Aisyah (a new NPC at Science Island's research station) and five
  quests:
  1. observe (2 wins);
  2. samples (3 herbs, 2 stone);
  3. experiment (4 wins);
  4. Raja Rafflesia (the "Forest Guardian" title);
  5. sail to the Mathematics Mountains.
  Story text in 7 languages.
- **The quest list shows the chapter under way.**

**3. Tested and passed**
- **Server:** `tests/rls/story.test.ts`, 6 passed on the live project; new: chapter two follows the first voyage,
  with its boss and title.
- **Unit tests:** 569 passed, 1 skipped:
  - every chapter matches the migrations;
  - each chapter ends with a voyage;
  - every quest starts with a talk;
  - all story text exists.
- **Browser tests:**
  - new `story.spec.ts`: Dr. Aisyah on Science Island tells her part and the talk reaches the server (the chapter-two
    state is a stand-in);
  - islands (sail and fight) and landscape pass with the new map tile.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** a real player playing from chapter one into chapter two in the browser (no
test plays the Guardian boss through to the voyage).

**5. Existing features modified:**
- **Story:** the quest list, the "every chapter done" wording.
- **Map:** Science Island (Dr. Aisyah at 24, 51).
- **NPC list:** the NPC types and appearances.

**6. Bugs discovered:** none.

**7. Bugs fixed:** none.

**8. Remaining blockers:** as in part 2.

**9. Files modified**
- **New:** `supabase/migrations/20261129140000_story_science.sql`, `tests/e2e/story.spec.ts`.
- **Changed:**
  - `src/features/story/{chapters,QuestTracker}.ts(x)` and their tests;
  - `src/game/{map,npcs}.ts`, `src/game/maps/science_island.ts`;
  - `src/i18n/locales/*`, `tests/rls/story.test.ts`, `playwright.config.ts`.
- **Docs:** decision #62, the audit, this tracker.

**10. Database and security changes:** chapter two's quest and step rows (pushed). No new functions or grants.

**11. Performance observations:** none new.

**12. Next three tasks**
1. **Phase 3, progression:** achievements and an Adventure Journal (quests and missions in one place).
2. **Phase 3, bosses:** distinct boss phases and exclusive rewards.
3. **The other three island chapters,** the same way as Science Island.

## Session 29 Nov 2026, part 3: Phase 2 (mastery and skill trees)

**1. Current phase:** Phase 2 of the improvement roadmap, learning (branch `learning-dashboard`, merged). Phase 1
was released: GitHub's tests, the website and the APK all passed.

**2. Implemented this session** (decision #61)
- **Six mastery levels**, from tries, accuracy and how long a topic has been remembered.
- **"My learning" page** (`/learning`, linked from both Home layouts):
  - topics by level;
  - this week against last week;
  - topics due for review;
  - subjects strongest first;
  - mastered topics;
  - a recommended next topic.
- **Skill trees** for mathematics, science, biology, programming and English (15 paths of real topics); later topics
  open as earlier ones reach Improving.

**3. Tested and passed**
- **Unit tests:** 567 passed, 1 skipped:
  - the level rules (one lucky answer can't reach Confident);
  - the summary and the weekly comparison;
  - every skill-tree topic has questions;
  - the dashboard and tree views.
- **Phone fit:** My learning and the skill tree at 740 × 360, 640 × 300 and 844 × 390, with a full set of stand-in
  topics; screenshots checked by eye at 740 × 360.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** the page with a real player's answers on a real phone (the tests use
stand-in topic rows).

**5. Existing features modified:** Home (a "My learning" tile and link), the router.

**6. Bugs discovered:** none. On phones the skill tree was shrunk to about 75% by its subject picker; the picker
moved into the tab row.

**7. Bugs fixed:** none needed.

**8. Remaining blockers:** as in part 2 (privacy address, lawyer, SMTP, room server, clearing test accounts).

**9. Files modified**
- **New:** `src/features/learning/*`.
- **Changed:** `src/app/App.tsx`, `src/features/home/{HomePage,HomeLobby}.tsx`, `src/i18n/locales/*`,
  `tests/e2e/phone-fit.spec.ts`.
- **Docs:** decision #61, the audit, this tracker.

**10. Database and security changes:** none. The page reads only the player's own rows.

**11. Performance observations:** the page loads on demand. The last two weeks of answers are fetched only on this
page.

**12. Next three tasks**
1. **Science Island chapter:** a scientist NPC, quests that use the island's monsters and Raja Rafflesia, on the
   same quest system (Phase 2, learning quests on each island).
2. **Phase 3:** achievements and an Adventure Journal; boss phases and rewards.
3. **A browser run of quests 2 to 5,** ending with the voyage into the Science Island chapter.

## Session 29 Nov 2026, part 2: Phase 1 (story and first adventure)

**1. Current phase:** Phase 1 of the improvement roadmap, core experience (branch `story-ch1`, merged). The owner
dropped the separate test project (decision #59).

**2. Implemented this session** (decision #60)
- **Quest system on the server:** `story_sync` checks each step against what really happened and pays each reward once.
- **Chapter one, "The Lost Knowledge", in Greenhaven:** five quests with story conversations in 7 languages:
  1. meet Elder Rowan and win a first battle (Leaf Crown);
  2. Nori's supplies;
  3. confused monsters;
  4. restore the Knowledge Crystal by beating the Guardian (the "Knowledge Guardian" title);
  5. sail to Science Island.
- **In the world:**
  - a quest card and quest list;
  - a gold marker over whoever is next;
  - "Quest complete!" with the next quest;
  - the Knowledge Crystal, dim until its quest is won.
- **Guided first adventure:** one tip at a time (walk, camera, talk, battle, harvest), worded for keys or touch, done
  by doing, skippable, remembered on the device.
- **Home:** shows the next quest; story titles appear in the title picker.

**3. Tested and passed**
- **Server:** `tests/rls/story.test.ts`, 5 passed on the live project:
  - steps only move for the right event;
  - wins from before a step don't count;
  - the reward pays once (the Leaf Crown included);
  - materials are really taken;
  - progress can't be written, and nobody else can read it.
- **Unit tests:** 558 passed, 1 skipped (the C++ compile).
- **Browser tests:**
  - the world test now plays the whole first quest: tips, story talk, the tracker, a battle, the reward, the Leaf
    Crown in the shop;
  - every browser test has now run this week: world, landscape, phone fit at every size, first-run, islands,
    harvest, board, pet, island, parents, hall and offline. All pass.
- **Build:** type-check and production build.

**4. Implemented but not fully tested**
- **Later quests in the browser:** quests 2 to 5 are checked by the server test and unit tests, but no browser test
  plays them through to the voyage.
- **Real phone:** the tips and the crystal haven't been seen on the owner's phone.

**5. Existing features modified**
- **World:** the dialogue box (story conversations), the world's talk routing, the HUD, the battle refresh.
- **Shared:** the modal (always takes taps), the title picker and `set_title` (story titles), Home (both layouts).
- **Map:** the Greenhaven map (the crystal at 14, 31).
- **Tests:** the world test.

**6. Bugs discovered**
- **Modals in the world:** modals inside the world's overlay ignored taps, so the reward and quest list couldn't be
  closed.
- **Walking tip:** loading into the world counted as walking, so the walking tip vanished before the player moved.
- **Hidden goal count:** the goal line hid the count on the HUD card, and didn't say only Greenhaven's monsters
  count.
- **Stale story:** a second player on the same device briefly saw the first one's story.

**7. Bugs fixed:** all four in item 6, each with a test that failed first.

**8. Remaining blockers**
- **Owner choices:** a privacy-request address, and a lawyer's check of the privacy page.
- **Owner setup:** custom SMTP, and deploying the room server (needed for Phase 4, multiplayer).
- **Before the public beta:** clear the test accounts from the live database (decision #59).

**9. Files modified**
- **New:**
  - `src/features/story/*`, `src/features/tutorial/*`;
  - `src/world3d/{QuestMarker,KnowledgeCrystal}.tsx`, `src/world3d/crystalLook(.test).ts`;
  - `supabase/migrations/20261129100000_story.sql`, `tests/rls/story.test.ts`.
- **Changed:**
  - `src/features/world/{WorldPage,DialogueBox}.tsx`, `src/world3d/World3D.tsx`,
    `src/features/battle/BattlePanel.tsx`;
  - `src/features/home/{HomePage,HomeLobby}.tsx`, `src/features/character/TitlePicker(.test).tsx`;
  - `src/components/ui/Modal.tsx`, `src/game/{store,map}.ts`, `src/game/maps/greenhaven.ts`;
  - `src/i18n/locales/*`, `src/test-setup.ts`, `tests/e2e/world.spec.ts`.
- **Docs:** `docs/decisions.md` (#59, #60), the audit, this tracker.

**10. Database and security changes**
- **Story migration (pushed):** three tables. Players can only read their own progress and the quest content.
- **`story_sync`:** `security definer`, a per-player lock, events used once, rewards once.
- **`set_title`:** also accepts titles earned in the story.

**11. Performance observations:** one small extra 3D group per island (the marker) and in Greenhaven (the crystal).
No new frame-rate measurements.

**12. Next three tasks**
1. **Phase 2, learning:** the six-level mastery dashboard and skill tree, and a chapter on each island using the same
   quest system (Science Island first).
2. **Phase 3, progression:** achievements and an Adventure Journal (quests and missions together), boss phases and
   rewards.
3. **A full browser run of quests 2 to 5:** add it once the Science Island chapter exists, so the voyage is tested
   end to end.

## Session 29 Nov 2026

**1. Current phase:** Phase 0.5, beta readiness (branch `beta-basics`, merged).

**2. Implemented this session**
- **Beta tag:** unreviewed lessons show "Beta" (with a "still being checked" tooltip) in all 7 languages; the owner
  chose to keep showing them.
- **Send feedback** (decision #58): a form with a type, 1 to 5 stars and 12 ready-made sentences, plus a text box for
  13 and over. It is on desktop Home, the phone Home "More" sheet and the world's settings, in all 7 languages.
  Admins and moderators read it in `/admin` ("Player feedback") and mark items done. The server rules are in the
  migration `20261128163202_feedback.sql`.
- **Privacy page** (`/privacy`): what the game keeps, never does, who sees it, where it is stored and how long, in
  English and Malay. It is linked from the welcome screen, sign-up, desktop Home and the More sheet.
- **Build number:** the Pages build passes the commit as `VITE_APP_VERSION`, so each feedback item names its build.

**3. Tested and passed**
- **Server tests:** all 26 files pass on a clean run (three batches of 24, 46 and 42 tests, plus the 11 files that
  passed on 28 Nov).
- **Unit tests:** 533 passed, 1 skipped (the C++ compile). New: the feedback form (under 13s get no text box; Send
  waits for a type and something to send; a refusal is explained and the text stays), the inbox, the privacy page
  (English, Malay, the two kept in step) and the settings button.
- **Phone fit:** 640 × 300, 740 × 360 and 844 × 390; the owner's 694 × 296 phone; the landscape test (4 passed). New
  checks: every part of the privacy page fits, and the feedback sheet (the adult version, the tallest) doesn't scroll.
- **Build:** type-check and production build.
- **Feedback on the server:** `tests/rls/feedback.test.ts`, 4 passed on the live project after the push (age rules,
  contact details, 500 characters, 5 an hour, players can't read the table, the inbox hides who sent it). The
  database linter and security advisors report no issues.

**4. Implemented but not fully tested**
- **A real phone:** sending feedback hasn't been tried on the owner's phone.
- **Privacy wording:** not checked by a lawyer, and the privacy-request address is empty (the page says it is being
  set up).

**5. Existing features modified**
- **Screens:** Home (desktop and phone), world settings, welcome, sign-up and `/admin`.
- **Lessons:** the lesson list now loads each lesson's status.
- **Release workflow:** `release.yml` passes the build number.

**6. Bugs discovered**
- **Home "More" sheet:** opening another sheet from it closed both, because the dialog's late close event cleared the
  new sheet. The phone test caught it with Send feedback.
- **Smallest phones:** the feedback sheet scrolled by 12 to 14 px at 640 × 300.
- **Stuck tests:** a browser test waits its full 15 minutes when the hourly guest sign-in limit refuses "Start Your
  Adventure", because clicks have no time limit of their own.

**7. Bugs fixed:** the first two in item 6. The teacher-class and pet-dressing failures from 28 Nov were not bugs:
they were the hourly guest sign-in limit.

**8. Remaining blockers**
- **Owner choice:** an address for privacy requests (the owner chose to leave it for now), and a lawyer's check of the
  privacy page.
- **Test project:** a separate Supabase test project (the owner sets it up in the other account); until then, tests
  use the live database in small batches.
- **Owner setup:** custom SMTP, and deploying the room server.

**9. Files modified**
- **New:** `src/features/feedback/*`, `src/features/privacy/*`, `src/features/admin/FeedbackInbox.tsx`,
  `supabase/migrations/20261128163202_feedback.sql`, `tests/rls/feedback.test.ts`.
- **Changed:**
  - `src/app/App.tsx`, `src/features/home/{HomePage,HomeLobby}.tsx`, `src/features/world/WorldSettings(.test).tsx`;
  - `src/features/landing/WelcomePage.tsx`, `src/features/authentication/SignupPage.tsx`;
  - `src/features/admin/AdminPage.tsx`, `src/features/academy/{AcademyPages,academyApi,language.test}.tsx?`;
  - `src/i18n/locales/*`, `tests/e2e/phone-fit.spec.ts`, `.github/workflows/release.yml`.
- **Docs:** `docs/decisions.md` (#58), the audit's status lines, this tracker.

**10. Database and security changes**
- **Feedback migration (pushed 29 Nov, with the owner's approval):** a `feedback` table closed to players (RLS on, no grants); three
  `security definer` functions. `send_feedback` checks the age band on the server, blocks phone numbers and emails,
  caps text at 500 characters and allows 5 an hour. `feedback_inbox` and `close_feedback` are for admins and
  moderators only and never return who sent an item.
- **Device detail:** feedback stores only the system name and screen size.

**11. Performance observations:** none new. The new pages load on demand (their own chunks).

**12. Next three tasks**
1. **Browser tests:** run the ones not run this week (parents, harvest, board, island, first-run, offline), in small
   batches; give the shared helpers a time limit, so a refused guest sign-in fails in seconds instead of 15 minutes.
2. **Test database:** the separate Supabase test project, once the owner has made it; then point the server and
   browser tests at it.
3. **Guided first adventure:** design it with the owner (Phase 1).

## Session 26–28 Nov 2026

**1. Current phase:** Phase 0 (audit) of the improvement roadmap in `docs/AUDIT-2026-11-28.md`; next is Phase 0.5,
beta readiness.

**2. Implemented this session**
- **Easier monsters:** normal monsters have 55–65 health, about three right answers (decision #51).
- **Phone proportions:** a closer phone camera and a compact battle (#52); full-screen app, the sky to the screen edge,
  and Home, Settings and the pet page fit the owner's phone (#55).
- **Defeat cutscene** (#53).
- **High graphics level;** Auto starts on Normal and no longer drops after battles (#54).
- **Arabic fixes and pausing:** Arabic battle-panel corners and text direction; the game pauses while the phone is
  upright.
- **Thin progress bars:** the Home and HUD XP bars, course bars and pet bars showed no fill; fixed.
- **Language Hall:** Arabic, Japanese, Korean and Mandarin courses, 12 lessons each (#56).
- **Code Academy:** Data Structures, AI basics, Machine Learning and C++ courses, 12 lessons each (#57), plus a
  "Lessons" GitHub workflow that compiles C++.
- **Paging on phones:** the Hall and the Academy page six courses to a screen; lesson word cards fit.
- **Owner documents:** a Malay Threads post, a feature list (`Downloads/EDUVENTURE-features.md`), this audit and tracker.

**3. Tested and passed**
- **Unit tests:** 524 passed, 1 skipped. The skip is the C++ compile, which needs g++; it passed on GitHub.
- **Browser tests:** world, landscape, phone fit and the Academy (including a full C++ lesson): 16 passed on 27 Nov.
- **Server tests:**
  - academy, language and battles/islands passed on 27 Nov;
  - on 28 Nov, 11 of 26 files passed: board, curriculum, difficulty, islands, marking, mastery, parents, returning,
    rls, slash and streaks.
- **Database:** advisors report no errors; `npm audit` finds 0 vulnerabilities.

**4. Implemented but not fully tested**
- **Language voices:** the Arabic, Japanese and Korean voices haven't been heard on a phone.
- **Real phone:** full screen and High graphics haven't been seen on the owner's real phone.
- **Language review:** the language courses haven't been checked by native speakers.

**5. Existing features modified**
- **Battles and world:** battle panel, world camera and quality settings, pet page layout, Home lobby, world settings.
- **App shell:** the progress bar component, the sky backdrop, and the native app start-up.
- **Lessons:** the lesson player (C++ mode) and the lesson rules (an id prefix per course).
- **Answer checking:** the answer normaliser (Japanese, Chinese and Arabic punctuation).

**6. Bugs discovered**
- **Auto graphics:** it dropped a level after every battle or tab switch.
- **Thin progress bars:** their gold fill was 0 px tall.
- **Arabic layout:** the battle header's corner was wrong and English punctuation sat at the wrong end.
- **Android build:** two APK builds failed on 27 Nov; the next build passed.
- **Unreviewed lessons are live:** `allow_draft_questions` is on, so all 144 "in review" lessons are shown to players.
- **Teacher classes:** the server test timed out creating a class on two runs.
- **Pet dressing:** the server test failed on two runs (the `look` field came back empty).

**7. Bugs fixed:** the first three in item 6.

**8. Remaining blockers**
- **Owner decision:** the lesson switch (publish reviewed lessons, or keep drafts visible for a known-tester beta).
- **Shared database:** server tests share the live database and its hourly guest sign-in limit, so a full run can't
  finish in one go.
- **Owner setup:**
  - custom SMTP for sign-up emails;
  - a Cloudflare deployment of the room server (for multiplayer);
  - a lawyer's check of the consent and privacy wording.

**9. Files modified (main ones)**
- **Battles and world:**
  - `src/features/battle/*` (BattlePanel, FinisherOverlay, QuestionCard, WhyNot);
  - `src/world3d/*` (World3D, Actors, DefeatBurst, finisher, Lively, livelyMotion, quality, qualityStore, wind, Ground);
  - `src/features/world/WorldSettings.tsx`, `src/features/home/HomeLobby.tsx`, `src/features/pet/PetPage.tsx`.
- **App shell:**
  - `src/components/ui/{FitToScreen,ProgressBar}.tsx`;
  - `src/app/{native,RotatePrompt}.ts(x)`;
  - `src/game/store.ts`, `src/features/parents/usePlayClock.ts`.
- **Lessons:** `src/features/academy/*` (LessonPlayer, LanguageStep, lessonSchema, speech, CodeEditor, KeyRow, AcademyPages).
- **Content and data:** `content/courses/*` (8 new courses), `src/i18n/locales/*`.
- **Workflow and docs:** `.github/workflows/content.yml`, `docs/decisions.md` (#51–#57), `docs/ROADMAP.md`.
- **Tests:** `tests/e2e/{phone-fit,world,academy}.spec.ts`, `tests/rls/{battles,islands,academy,language}.test.ts`.

**10. Database and security changes**
- **Migrations:**
  - `easier_monsters`;
  - `more_course_languages` (Arabic, Japanese, Korean and Mandarin; `norm_answer` ignores 。！？؟);
  - `cpp_courses`;
  - 8 generated lesson migrations.
- **Security check (28 Nov):**
  - no secrets anywhere in the git history;
  - the repository is public, so question answers are readable on GitHub (the owner keeps it public for now);
  - the database's guest sign-in limit is active.

**11. Performance observations**
- **Software 3D in tests:** Low runs at about 6.9 fps, Normal at 5 and High at 3.4. Auto settles at Low.
- **Laptop GPU:** Auto reaches High about 7 seconds after the world opens.
- **Not measured:** a real phone.

**12. Next three tasks**
1. **Finish verification:** rerun the teacher, pet, island and other rate-limited server tests in small hourly
   batches; run the browser tests not run this week; fix anything really broken (teacher classes, pet dressing).
2. **Beta readiness:** the owner's lesson-switch decision, then a privacy page and an in-game "Send feedback" button.
3. **Test database:** a separate Supabase project for automated tests (needs the owner to create it), then the design
   of the guided first adventure.
