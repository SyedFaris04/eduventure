import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { i18n, initI18n } from '../../i18n'
import { PrivacyLink } from './PrivacyLink'
import { PrivacyPage, TermsPage } from './PrivacyPage'
import { privacyText } from './privacyText'
import { termsText } from './termsText'

const show = () => render(<MemoryRouter><PrivacyPage /></MemoryRouter>)

describe('Privacy page', () => {
  beforeAll(async () => {
    await initI18n()
  })
  afterEach(() => i18n.changeLanguage('en'))

  it('says what is kept, what never happens and where it is stored, in plain English', () => {
    show()
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy' })).toBeTruthy()
    expect(screen.getByText(/No adverts, no tracking/)).toBeTruthy()
    expect(screen.getByText(/Supabase in Tokyo, Japan/)).toBeTruthy()
    expect(screen.getByText(/being set up before the public launch/)).toBeTruthy() // no contact chosen yet: said plainly
    expect(screen.getByRole('link', { name: /Back/ })).toBeTruthy()
  })

  it('shows Malay to Malay players, and English in the other languages until it is checked', async () => {
    await i18n.changeLanguage('ms')
    show()
    expect(screen.getByRole('heading', { level: 1, name: 'Privasi' })).toBeTruthy()
    expect(screen.getByText(/Tiada iklan/)).toBeTruthy()
    expect(privacyText('ar').title).toBe('Privacy')
  })

  it('keeps the English and Malay notices in step, section for section and line for line', () => {
    const shape = (lang: string) => privacyText(lang).sections.map((s) => s.items.length)
    expect(shape('ms')).toEqual(shape('en'))
  })

  it('covers friends, the arena, the room server and the player totals, and how long messages are kept', () => {
    show()
    expect(screen.getByText(/your friend code/)).toBeTruthy()
    expect(screen.getByText(/Messages to friends are deleted after 30 days/)).toBeTruthy()
    expect(screen.getByText(/weekly points on the leaderboard/)).toBeTruthy()
    expect(screen.getByText(/pass through a Cloudflare server/)).toBeTruthy()
    expect(screen.getAllByText(/totals that never name anyone/).length).toBeGreaterThan(0)
    expect(screen.getByText(/How smoothly the 3D world runs.*whether you play on the web or in the Android app/)).toBeTruthy()
    expect(screen.getByText(/While you are in a party, its members see which island you are on/)).toBeTruthy()
  })
})

describe('Terms page', () => {
  beforeAll(async () => {
    await initI18n()
  })
  afterEach(() => i18n.changeLanguage('en'))

  it('gives the rules in plain English and says it is a draft for the beta', () => {
    render(<MemoryRouter><TermsPage /></MemoryRouter>)
    expect(screen.getByRole('heading', { level: 1, name: 'Terms of use' })).toBeTruthy()
    expect(screen.getByText(/can't be bought, sold or swapped for real money/)).toBeTruthy()
    expect(screen.getByText(/a lawyer will check/)).toBeTruthy()
  })

  it('shows Malay to Malay players, kept in step with English', async () => {
    await i18n.changeLanguage('ms')
    render(<MemoryRouter><TermsPage /></MemoryRouter>)
    expect(screen.getByRole('heading', { level: 1, name: 'Terma penggunaan' })).toBeTruthy()
    const shape = (lang: string) => termsText(lang).sections.map((s) => s.items.length)
    expect(shape('ms')).toEqual(shape('en'))
    expect(termsText('ja').title).toBe('Terms of use')
  })

  it('is linked next to Privacy everywhere the privacy link appears', () => {
    render(<MemoryRouter><PrivacyLink /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Privacy' }).getAttribute('href')).toBe('/privacy')
    expect(screen.getByRole('link', { name: 'Terms' }).getAttribute('href')).toBe('/terms')
  })
})
