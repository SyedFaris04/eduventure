# EDUVENTURE development tracker

Updated at the end of every development session (owner's standing instruction, 28 Nov 2026). Newest session first.
Planned work is never listed as implemented. Statuses use the audit's words: WORKING, PARTIALLY WORKING,
NOT IMPLEMENTED, BROKEN, NEEDS VERIFICATION.

## Session 29 Nov 2026

**1. Current phase:** Phase 0.5, beta readiness.

**2. Implemented this session**
- **Beta tag:** unreviewed lessons show "Beta" (with a "still being checked" tooltip) in all 7 languages; the owner
  chose to keep showing them.

**3. Tested and passed**
- **Server tests:** all 26 files pass on a clean run (three batches of 24, 46 and 42 tests, plus the 11 files that
  passed on 28 Nov).
- **Phone fit:** the 740 × 360 check with the Beta tag.
- **Unit tests:** 525 passed, 1 skipped.

**4. Implemented but not fully tested:** none.

**5. Existing features modified:** the lesson list now loads each lesson's status.

**6. Bugs discovered:** none.

**7. Bugs fixed:** none. The teacher-class and pet-dressing failures from 28 Nov were not bugs: they were the hourly
guest sign-in limit.

**8. Remaining blockers**
- **Test project:** a separate Supabase test project (the owner sets it up in the other account); until then, tests
  use the live database in small batches.
- **Owner setup:** custom SMTP, and deploying the room server.

**9. Files modified**
- **Code:** `src/features/academy/{AcademyPages,academyApi,language.test}.tsx?`, `src/i18n/locales/*`.
- **Docs:** this tracker, and the audit's status table.

**10. Database and security changes:** none.

**11. Performance observations:** none new.

**12. Next three tasks**
1. **Browser tests:** run the ones not run this week (islands, hall, pet, parents, harvest, board, island, first-run,
   offline), in small batches.
2. **Beta basics:** a privacy page, and an in-game "Send feedback / report a bug" button.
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
