# Release checklist

Written for the owner. Part A runs for every release (most of it on its own). Part B is the list before the public
launch. Part C is the test on real phones, which only the owner can do. Part D is launch day, in order.

The release is the website (`/eduventure/`, game at `/eduventure/play/`) and the APK download from GitHub Releases.
There is no Google Play listing for now (owner's choice, 12 Dec 2026).

## A. Every release

GitHub Actions does the first three on every push to `main`. Nothing is published unless they pass.

| Step | Command | Must show |
|---|---|---|
| Unit tests | `npm test` | all passed |
| Type check and build | `npm run build` | no errors |
| Published-site check | `npm run build:pages` then `npm run check:pages` | `pages ok` |
| After any database change: server tests for that area | `npx vitest run --config vitest.rls.config.ts tests/rls/<area>.test.ts` | all passed |
| After any database change: security check | `npx supabase db query --remote --yes -f tests/sql/security-ok.sql` | `problems: 0` |
| After a screen change: phone layouts | `npx playwright test tests/e2e/landscape.spec.ts tests/e2e/phone-fit.spec.ts --project=online` | all passed |
| After editing blocked words | `tests/sql/names-ok.sql` and `tests/sql/text-ok.sql` | `wrong: 0` |
| New or edited questions and lessons | Review and publish them in `/admin` | Nothing reaches players until published |

The live project allows about 30 guest sign-ins an hour, so a full run of the server and browser tests must be spread
over a few hours.

## B. Before the public launch

Owner items show ⏳ until the owner reports them done: the repository can't see the dashboards.

| Item | Status (12 Dec 2026) |
|---|---|
| No unreviewed content served (draft switch off) | ✅ Done 5 Dec |
| Test accounts marked, so real players can be counted | ✅ Done 5 Dec (decision #84) |
| Player numbers in `/admin` (with events, learning gains and frame rates) | ✅ Done 5 Dec and 9 Dec (decisions #85, #98) |
| Privacy page matches what the game keeps | ✅ Updated 12 Dec (names the sign-in check); ⏳ a lawyer's check and a contact address (owner) |
| Terms of use page | ✅ Done 5 Dec (decision #87); ⏳ a lawyer's check (owner) |
| Friend messages really deleted after 30 days | ✅ Daily job since 5 Dec (decision #86) |
| Security review | ✅ [SECURITY_REVIEW.md](SECURITY_REVIEW.md), `problems: 0` on 12 Dec |
| Multiplayer room server deployed | ✅ Live on Cloudflare (owner deploys changes) |
| CAPTCHA on sign-in | ✅ The app is ready (decision #99); ⏳ **at launch**: part D steps 1–6 |
| Separate test project for the automated tests | ⏳ **At launch**, before the CAPTCHA (part D step 1) |
| Custom SMTP for sign-up and reset emails | ⏳ Owner (Supabase → Authentication → Emails → SMTP) |
| Backups checked and one restore tried | ⏳ Owner (Supabase → Database → Backups) |
| Moderators named, with a response time for reports | ⏳ Owner |
| Fractions Week (14–20 Dec) published | ⏳ Owner, by Monday 14 Dec (`/admin` → Events; it is a draft) |
| Lost Treasure clues reviewed and published | ⏳ Owner, before 21 Dec. `lost_treasure_2026` itself stays a draft until then |
| Real-phone test (part C) | ⏳ Owner |

## C. Real-phone test

Use the newest APK from the website, on your phone and, for the multiplayer steps, a second phone or a computer. For
each step, write ✅, ❌ or a short note. Anything ❌ becomes a bug to fix.

**The app**
1. Install the APK. The icon is the gold compass symbol on night blue. On Android 8 and newer, check it in more than
   one icon shape if your launcher allows.
2. Open it: the night-sky splash shows, then the loading screen.
3. Minimise the app while music plays: the music stops. Come back: it starts again.

**The world** (Settings → Graphics)
4. On **Low**, **Normal** and **High**, walk around Greenhaven for a minute each. Note which feel smooth and which
   stutter, and whether the phone gets hot.
5. Watch for weather (rain, leaves, mist). It changes every 6 minutes, so it may take a while.
6. **Joystick:** put your thumb anywhere in the bottom-left area; the stick appears under it and the hero walks.
7. **Settings → Customise controls:** drag the joystick, map and action button somewhere new with your thumb; change a
   size and the transparency; Save. Close and reopen the app: they stay where you put them.
8. **Settings → Turning speed:** turn the camera with two fingers at 50% and at 200%. The difference should be clear.
9. Win a battle: the defeat cutscene plays and can be skipped with a tap.

**Two players** (phone A and phone B, each signed in)
10. Both go to the same island: each sees the other's hero move.
11. Wave with the smile button: the other side sees it. Turn "visible to others" off on A: A disappears from B.
12. **Friends:** A shows its friend code and B adds it, then A accepts. Send a message each way.
13. **Duel:** A challenges B from the Friends page. Play a few rounds: both see the same question, and the first right
    answer takes a life.

**Afterwards**
14. As admin, open `/admin`: the player numbers count your phones' accounts. A guest made on 5 Dec or later counts as
    a real player.

**Added since Phase 1** (one phone is enough unless it says two)
15. **Events:** open Events from Home (or the Journal). What's on now, coming up and past each show, or "No events
    right now".
16. **Festival** (only while one is on; check the dates in `/admin` → Events): Shop → Festival stall opens, and
    Journal → Missions shows the festival missions.
17. **Lost Treasure** (once published): Events → the expedition → Map. Follow a clue to its place and pick up the
    fragment.
18. **Party and team fight** (two phones): A invites B from Friends; B taps Accept. Both see Party (2). Start the team
    boss fight: each phone has its own hearts, and a right answer on either hurts the boss.
19. **Explorer's notebooks:** explore an island until "New notebook pages" shows; open the notebook and answer
    questions to read on.
20. **Class challenge** (a teacher account and a student account): on the Teacher page, set a class challenge. On the
    student's phone, Events shows it with progress, and "Players who have helped" counts up.
21. **Frame rates:** with a real account (made on or after 5 Dec, not by the tests), stay in the world for a minute on
    each graphics level. The next day, `/admin` → Player numbers → Frame rates shows your phone's readings.
22. **Phone sideways:** every screen you opened above fits with no page scrolling.

## D. Launch day

Do these in order. Steps 1–6 belong together (decision #88). The CAPTCHA would stop the automated tests, so the
tests move first. The site key ships before the secret is switched on: Supabase ignores the check while its
protection is off, but once it is on, a page without the check fails every sign-in.

1. **Test project.** Create a second Supabase project (free), then ask Claude to move the tests onto it. That
   involves:
   - pushing every migration there;
   - turning on anonymous sign-ins, which a new project has off;
   - publishing its questions, which arrive as "in review" (your approvals live in the live project);
   - making the admin, teacher and parent test accounts and the admin role;
   - pointing the server tests (`.env.test.local`), the browser tests (`playwright.config.ts`) and the six browser
     tests with their own admin connection at it, together.

   The two-player test and `server/rooms/smoke.mjs` sign in on the live project, so run them before step 5 or give
   them a test copy of the room server. Finish when one server test and one browser test pass on the test project.
2. **Turnstile widget.** Cloudflare dashboard → Turnstile → Add widget:
   - hostname `syedfaris04.github.io`;
   - mode **Managed**.

   This gives a **site key** (public) and a **secret key** (private). The APK opens the same site, so one widget
   covers both.
3. **Site key into the build.** GitHub → the repository → Settings → Secrets and variables → Actions → Variables →
   New variable `VITE_TURNSTILE_SITE_KEY` = the site key. Then Actions → Release → Run workflow (on `main`), and wait
   until it finishes and the APK is attached to the release.
4. **Check before switching on.** In a private window on the website: start as a guest and log in. Both work as
   before, and a Cloudflare check may run. Install the new APK and do the same.
5. **Secret into Supabase.** On the live project: Authentication → Attack Protection → enable CAPTCHA protection,
   provider **Turnstile**, and paste the **secret** key. From now on, a sign-in without a passed check fails.
6. **Check it.**
   - On the website (private window) and in the new APK: start as a guest, sign up, log in, and ask for a password
     reset. Each works.
   - If Cloudflare shows its box, it is centred, fits the phone sideways, and has a Cancel button.
   - If any fail, turn CAPTCHA protection off again (step 5). Players can sign in at once while you look.
   - **After this,** signing in works only on the website and in the APK, because the widget allows only
     `syedfaris04.github.io`. For local play and the dev server, point `.env.local` at the test project.
7. **Contact address.** Put the privacy-request address in `PRIVACY_CONTACT` (`src/features/privacy/privacyText.ts`)
   and push it.
8. **Emails.** Turn on custom SMTP (part B), then sign up with a fresh address to see the email arrive.
9. **Share the links.** Website: https://syedfaris04.github.io/eduventure/. APK:
   https://github.com/SyedFaris04/eduventure/releases/latest/download/eduventure.apk.
10. **First days.** Each day, open `/admin`:
   - Player numbers (real players, frame rates);
   - the report queue;
   - player feedback.
