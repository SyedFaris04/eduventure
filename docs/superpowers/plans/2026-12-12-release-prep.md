# Release preparation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** prepare the website and APK release. The CAPTCHA becomes ready to switch on, one player-visible line is
fixed, and the checklist, changelog and tracker become current.

**Architecture:**
- `captchaToken()` in `src/features/authentication/captcha.ts` runs an invisible Turnstile widget on demand.
- `authActions.ts` passes its token to the four Supabase calls that the CAPTCHA protects.
- Without `VITE_TURNSTILE_SITE_KEY`, the helper returns `undefined` and nothing changes.

**Tech Stack:** React 19, supabase-js, i18next (7 locales), vitest (jsdom).

**Spec:** `docs/superpowers/specs/2026-12-12-release-prep-design.md`

## Global Constraints

- Only the public site key may sit in a `VITE_` variable. The Turnstile secret never enters the repository.
- Every new locale key exists in all 7 locales: en, ms, es, ar, zh, fr, ja.
- Landscape phones: the overlay fits 740 × 360.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- **The Turnstile script cannot load** (offline, blocked). The attempt ends with `auth.errors.captcha`, and the button
  works again. It never hangs.
- **A second attempt after a failure** gets a new token, because tokens are single-use. The widget from the first
  attempt is gone.
- **Arabic (right-to-left) and a 740 × 360 phone:** the interactive checkbox is centred and fits.
- **A token Supabase rejects** (`captcha_failed`) shows the CAPTCHA message, not "something went wrong".
- **No site key** (every test and today's build): the calls are byte-for-byte what they are now.

---

### Task 1: Turnstile token helper and its use in sign-in

**Files:**
- Create: `src/features/authentication/captcha.ts`, `src/features/authentication/captcha.test.ts`
- Modify: `src/features/authentication/authActions.ts`, `src/features/authentication/auth.test.ts`, the 7 locale
  files (`auth.errors.captcha`), `.env.example`, `.github/workflows/release.yml`,
  `src/features/privacy/privacyText.ts` (en and ms line, `UPDATED` 2026-12-12)

**Interfaces:**
- Produces: `captchaToken(): Promise<string | undefined>`.
  - It reads `import.meta.env.VITE_TURNSTILE_SITE_KEY` at call time.
  - It rejects with `AuthMessageError('auth.errors.captcha')` on a load failure, error, timeout or unsupported browser.
- Produces: the `AuthMessageError` class moves to `captcha.ts` (re-exported from `authActions.ts`) to avoid an import
  cycle.

- [ ] **Step 1: Write the failing tests** in `captcha.test.ts`, using a fake `window.turnstile`:
  - `returns undefined and adds nothing when no site key is set`: resolves `undefined`, and
    `document.body.children.length` is unchanged.
  - `returns the token from the widget and removes it`: the fake `render` stores the options, and the fake `execute`
    calls `callback('tok')`. Expect `'tok'`, `render` called with `sitekey` equal to the stubbed key,
    `execution: 'execute'` and `appearance: 'interaction-only'`, then `remove` called, and the overlay gone from the
    DOM.
  - `fails with the captcha message when the widget errors`: the fake `execute` calls `'error-callback'`. Expect a
    rejection with `{ key: 'auth.errors.captcha' }` and the overlay gone.
  - `fails with the captcha message when the script cannot load`: there is no `window.turnstile`, and the injected
    `<script>` fires `error`. Expect a rejection with `{ key: 'auth.errors.captcha' }`.

  In `auth.test.ts`, add:
  - `logIn sends the captcha token when a site key is set`: stub the env, put a fake turnstile on `window` that
    returns `'tok'`, and expect `signInWithPassword` to be called with
    `{ email, password, options: { captchaToken: 'tok' } }`;
  - to `mapAuthError`, `captcha_failed` → `auth.errors.captcha`.
- [ ] **Step 2: Run** `npx vitest run src/features/authentication`. Expected: FAIL, because `./captcha` does not exist.
- [ ] **Step 3: Implement `captcha.ts`.**
  - Load the script once: `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`, `async`. Reuse
    the same promise, and drop it on an error so that a later attempt retries.
  - Overlay: a fixed, full-screen `div` with no pointer events, the widget centred. It gets `role="dialog"` and an
    `aria-label` from the label `auth.captcha` only while it is interactive: dim it in `before-interactive-callback`
    and undim it in `after-interactive-callback`.
  - Render with `{ sitekey, execution: 'execute', appearance: 'interaction-only', callback, 'error-callback',
    'timeout-callback', 'expired-callback', 'unsupported-callback' }`, then `execute(id)`.
  - Clean up (`remove(id)` and remove the overlay) in every outcome.

  In `authActions.ts`:
  - `startGuest`, `signUp`, `logIn` and `requestPasswordReset` await `captchaToken()` and add `captchaToken` to their
    options only when it is defined. `startGuest` still passes `undefined` when there is neither a test mark nor a
    token.
  - Add `case 'captcha_failed'` to `mapAuthError`.
- [ ] **Step 4: Run** `npx vitest run src/features/authentication`. Expected: all pass, including the 4 unchanged
  `startGuest` tests.
- [ ] **Step 5: Add the rest.**
  - Locale keys in all 7 locales:
    - `auth.errors.captcha`: en "We couldn't check that you're a person. Check your connection and try again.";
    - `auth.captcha`: en "Quick check that you're a person".
  - `.env.example`: a commented `VITE_TURNSTILE_SITE_KEY=` with a note.
  - `release.yml` env: `VITE_TURNSTILE_SITE_KEY: ${{ vars.VITE_TURNSTILE_SITE_KEY }}`.
  - The privacy line, en and ms.
- [ ] **Step 6: Run** `npx vitest run src/features/authentication src/features/privacy src/i18n` and `npx tsc -b`.
  Expected: pass.
- [ ] **Step 7: Commit** with `feat(auth): Turnstile CAPTCHA ready to switch on (dormant until a site key is set)`.

### Task 2: Class helpers line without a plural

**Files:** `src/i18n/locales/*.json` (`events.class.helpers`), `src/features/events/EventHub.test.tsx:156`

- [ ] **Step 1:** change the test to expect `'Players who have helped: 4'`. Run
  `npx vitest run src/features/events/EventHub.test.tsx`. Expected: FAIL.
- [ ] **Step 2:** change `events.class.helpers` in all 7 locales to "Players who have helped: {{n}}" (translated, no
  plural form).
- [ ] **Step 3:** run it again. Expected: PASS.
- [ ] **Step 4: Commit** with `fix(events): class helpers line reads right for one player`.

### Task 3: Release checklist, launch steps and docs

**Files:**
- `docs/RELEASE_CHECKLIST.md`
- `docs/decisions.md` (#99)
- `docs/CHANGELOG.md`
- `docs/TRACKER.md`
- `docs/IMPROVEMENT_ROADMAP.md` (Phase 10 status)

- [ ] **Step 1: Update Part B** with today's status of each item.
- [ ] **Step 2: Add a Part D "Launch day"**, in order:
  1. Create a separate Supabase test project, and point `.env.test.local` and the tests at it.
  2. Create the Turnstile widget (hostname `syedfaris04.github.io`, mode Managed).
  3. Put the secret in Supabase → Authentication → Attack Protection (Turnstile).
  4. Set the site key as the GitHub variable `VITE_TURNSTILE_SITE_KEY`, and add it to `.env.local`.
  5. Push, wait for the Release run, then sign up, log in, start as a guest and reset a password on the site and in
     the APK.
  6. Do the other owner steps: the contact address in `PRIVACY_CONTACT`, custom SMTP, the backup restore, naming
     moderators, publishing the event drafts.
- [ ] **Step 3: Extend Part C** with real-phone steps for:
  - festivals and the festival stall;
  - the events hub;
  - Lost Treasure;
  - parties and team fights;
  - notebooks;
  - a class challenge;
  - the frame-rate readings in /admin;
  - sign-in with the CAPTCHA on.
- [ ] **Step 4:** add decision #99 (Turnstile on demand, dormant until the key is set, and why), the CHANGELOG
  release-preparation entry, the TRACKER session entry, and Phase 10 marked in progress or done in
  IMPROVEMENT_ROADMAP.
- [ ] **Step 5: Commit** with `docs(release): launch-day steps, refreshed checklist and real-phone steps`.

### Task 4 (finishing): full check

Run the unit tests, the build, `build:pages` plus `check:pages`, the batch (rls + online e2e), the two-player tests,
offline and website, the security check and every SQL check. Then write TESTING_REPORT and merge per the standing
instruction.
