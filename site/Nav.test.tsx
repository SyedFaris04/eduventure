import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { COPY } from './copy'
import { APK_URL } from './links'
import { Nav } from './Nav'

const t = COPY.en

describe('the website navigation', () => {
  it('links to the real sections, the game and the app', () => {
    render(<Nav t={t} lang="en" setLang={() => undefined} />)
    const nav = screen.getByRole('navigation', { name: 'Main' })
    for (const [name, href] of [['Features', '#features'], ['Worlds', '#worlds'], ['Gameplay', '#gameplay'], ['Community', '#community'], ['Safety', '#safety']])
      expect(within(nav).getByRole('link', { name }).getAttribute('href')).toBe(href)
    for (const link of within(nav).getAllByRole('link', { name: 'Play now' })) expect(link.getAttribute('href')).toBe('play/')
    expect(within(nav).getByRole('link', { name: 'Download for Android' }).getAttribute('href')).toBe(APK_URL)
    expect(within(nav).getByRole('link', { name: 'EDUVENTURE Learn by playing' }).getAttribute('href')).toBe('#top')
  })

  it('the phone menu opens, closes with Escape, and closes after choosing a section', () => {
    render(<Nav t={t} lang="en" setLang={() => undefined} />)
    const button = screen.getByRole('button', { name: 'Open the menu' })
    fireEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    const menu = document.getElementById('site-menu')!
    expect(within(menu).getByRole('link', { name: 'Download for Android' }).getAttribute('href')).toBe(APK_URL)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(document.getElementById('site-menu')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Open the menu' }))
    fireEvent.click(within(document.getElementById('site-menu')!).getByRole('link', { name: 'Worlds' }))
    expect(document.getElementById('site-menu')).toBeNull()
  })

  it('switches the page to Malay', () => {
    const setLang = vi.fn()
    render(<Nav t={t} lang="en" setLang={setLang} />)
    fireEvent.click(screen.getAllByRole('button', { name: /Bahasa Melayu|BM/ })[0])
    expect(setLang).toHaveBeenCalledWith('ms')
  })
})
