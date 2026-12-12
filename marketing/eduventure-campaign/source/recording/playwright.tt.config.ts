import { defineConfig } from '@playwright/test'
import base from './playwright.config'

// The TikTok series (Dec 2026): the same off-screen 1080 × 1920 Chrome as the first campaign, with the browser's
// language set to Malaysian Malay, so the game and the website show their own Malay text (both pick the language
// from navigator.languages). Run from the repo root:
//   npx playwright test -c marketing/eduventure-campaign/source/recording/playwright.tt.config.ts [file]
export default defineConfig({
  ...base,
  testMatch: ['tt-*.capture.ts'],
  use: { ...base.use, locale: 'ms-MY', actionTimeout: 30_000 }, // a missing button fails the shot, not the whole session
})
