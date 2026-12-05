# Release checklist

Written for the owner. Part A runs for every release (most of it on its own). Part B is the list before the public
launch. Part C is the test on real phones, which only the owner can do.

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

| Item | Status (5 Dec 2026) |
|---|---|
| No unreviewed content served (draft switch off) | ✅ Done 5 Dec |
| Test accounts marked, so real players can be counted | ✅ Done 5 Dec (decision #84) |
| Player numbers in `/admin` | ✅ Done 5 Dec (decision #85) |
| Privacy page matches what the game keeps | ✅ Updated 5 Dec; ⏳ a lawyer's check and a contact address (owner) |
| Terms of use page | ✅ Done 5 Dec (decision #87); ⏳ a lawyer's check (owner) |
| Friend messages really deleted after 30 days | ✅ Daily job since 5 Dec (decision #86) |
| Security review | ✅ [SECURITY_REVIEW.md](SECURITY_REVIEW.md), `problems: 0` |
| CAPTCHA on guest sign-up | ⏳ **At launch** (decision #88): turn on Turnstile and move the tests to a separate test project, together |
| Custom SMTP for sign-up and reset emails | ⏳ Owner (Supabase → Authentication → Emails → SMTP) |
| Backups checked and one restore tried | ⏳ Owner (Supabase → Database → Backups) |
| Moderators named, with a response time for reports | ⏳ Owner |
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
