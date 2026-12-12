# Phase 10: public release preparation (design)

**Date:** 12 Dec 2026. **Owner's choice:** release as the website plus the APK download; no Google Play listing.

## Why

Strangers will be able to sign up once the game is shared. Decision #88 says the CAPTCHA goes on at launch,
together with moving the automated tests to a separate project. Today, the app sends no CAPTCHA token. Switching on
Supabase's bot protection now would make every sign-in fail. The release checklist is also dated 5 Dec, and its
real-phone steps stop at Phase 1 features.

## Goals

1. **The CAPTCHA is ready to switch on.** The app can send a Cloudflare Turnstile token with the four sign-in calls
   that Supabase protects:
   - guest start (`signInAnonymously`);
   - sign-up;
   - log-in;
   - password reset email.

   The new code is dormant until a public site key (`VITE_TURNSTILE_SITE_KEY`) is set, so nothing changes for
   players or tests today.
2. **The release checklist is current.**
   - Part B carries today's statuses.
   - Part C adds real-phone steps for the features from Phases 2–9.
   - A new launch-day section gives the exact order for switching on the CAPTCHA, the test project and the other
     owner steps.
3. **A player-visible fix.** On a class challenge, the "N classmates have helped" line reads "1 classmates" and counts
   the player too. It is reworded so that it needs no plural and is true when it includes the player.
4. **A final full test pass** on the release candidate, plus the launch entries in the changelog and the tracker.

## Non-goals

- A Google Play listing or an AAB build. These were the owner's call: not now.
- Switching the CAPTCHA on, creating Turnstile keys, or moving the tests to another project. These need the owner's
  Cloudflare and Supabase accounts, so the checklist describes them.
- The other Phase 8 leftovers: the missing reason for an archived class, and date filters on the counting. Neither is
  more likely with strangers, so both stay on the list.

## Approach (my call)

| Option | Trade-off |
|---|---|
| **A. One helper fetches a token on demand** (chosen) | `captchaToken()` renders an invisible Turnstile widget in a small overlay, runs it, returns the token and removes the widget. `authActions` calls it, so no page changes and every attempt gets a fresh single-use token. The checkbox appears, centred, only when Cloudflare wants an interaction. |
| B. A widget on each form | This is the usual pattern, but it changes four pages, adds 65 px to tight landscape layouts, and needs a reset after each failed attempt. |
| C. hCaptcha | Supabase supports it too, but decision #88 names Turnstile, which is free and usually invisible. |

**Details**
- The script is `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`, loaded once.
- The widget uses `execution: 'execute'` and `appearance: 'interaction-only'`.
- An error, timeout or unsupported browser ends the attempt with `auth.errors.captcha`, in 7 languages. The pages
  already show these messages and re-enable their buttons.
- A Supabase `captcha_failed` error maps to the same message.
- With no site key, `captchaToken()` returns `undefined`, so the calls are unchanged. The existing guest-start tests
  still pass as they are.
- The APK loads the live site (`server.url`), so the web and the app share one Turnstile hostname,
  `syedfaris04.github.io`. Cloudflare supports Turnstile in Android WebViews, which need JavaScript and DOM storage.
  Capacitor turns both on.
- The privacy page (en and ms) gets one line about the check: Cloudflare sees the internet address and browser
  details; we learn only whether the check passed.

## Constraints

- Only the public site key goes in a `VITE_` variable. The Turnstile secret goes only into Supabase (Authentication →
  Attack Protection).
- `release.yml` passes `vars.VITE_TURNSTILE_SITE_KEY` to the build.
- Phones are landscape: the overlay must fit 740 × 360.
