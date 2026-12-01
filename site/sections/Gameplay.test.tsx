import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { COPY } from '../copy'
import { Gameplay } from './Gameplay'

const t = COPY.en

describe('the gameplay gallery', () => {
  it('shows a real screenshot, labelled as gameplay, with its caption', () => {
    render(<Gameplay t={t} />)
    const big = screen.getByRole('img', { name: 'Exploration' })
    expect(big.getAttribute('src')).toMatch(/shots\/play-explore\.jpg$/)
    expect(screen.getByText('Gameplay screenshot')).toBeTruthy()
    expect(screen.getByText(t.gameplay.items.explore.text)).toBeTruthy()
  })

  it('choosing a thumbnail shows that screenshot; the arrow keys move along', () => {
    render(<Gameplay t={t} />)
    const thumbs = within(screen.getByRole('group', { name: 'Choose a screenshot' }))
    fireEvent.click(thumbs.getByRole('button', { name: 'Code Academy' }))
    expect(screen.getByRole('img', { name: 'Code Academy' }).getAttribute('src')).toMatch(/play-academy\.jpg$/)
    expect(thumbs.getByRole('button', { name: 'Code Academy' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.keyDown(thumbs.getByRole('button', { name: 'Code Academy' }), { key: 'ArrowRight' })
    expect(screen.getByRole('img', { name: 'Language Hall' })).toBeTruthy()
    expect(document.activeElement).toBe(thumbs.getByRole('button', { name: 'Language Hall' }))
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' }) // wraps round to the first
    expect(screen.getByRole('img', { name: 'Exploration' })).toBeTruthy()
  })
})
