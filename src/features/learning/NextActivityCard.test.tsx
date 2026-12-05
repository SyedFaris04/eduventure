import { beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'
import { usePlace } from '../../game/placeStore'
import type { Focus } from './focusApi'
import type { Suggestion } from './next'
import { NextActivityCard } from './NextActivityCard'

const hook = vi.hoisted(() => ({ value: { suggestion: null, focus: null, isPending: false } as { suggestion: Suggestion | null; focus: Focus | null; isPending: boolean; isError?: boolean; practised?: boolean } }))
const api = vi.hoisted(() => ({ setFocus: vi.fn() }))
vi.mock('./useNextActivity', () => ({ useNextActivity: () => hook.value }))
vi.mock('./focusApi', async (orig) => ({ ...(await orig<typeof import('./focusApi')>()), setFocus: api.setFocus }))

const weakest: Suggestion = { subject: 'mathematics', topic: 'Fractions', island: 'mathematics_mountains', reason: 'weakest', detail: { right: 1, tried: 5 } }

function show(travel = true) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/home']}>
        <Routes>
          <Route path="/home" element={<NextActivityCard uid="u1" travel={travel} />} />
          <Route path="/world" element={<p>the world</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeAll(async () => {
  await initI18n()
})
beforeEach(() => {
  hook.value = { suggestion: weakest, focus: null, isPending: false }
  api.setFocus.mockReset().mockResolvedValue({ subject: 'mathematics', topic: 'Fractions', reason: 'weakest', island: 'mathematics_mountains', expires_at: '2099-01-01T00:00:00Z', left: 5 })
  usePlace.setState({ place: 'greenhaven' })
})

it('shows the topic, the reason in words and Go there', () => {
  show()
  expect(screen.getByText('Next for you')).toBeInTheDocument()
  expect(screen.getByText('Fractions')).toBeInTheDocument()
  expect(screen.getByText('Your weakest topic: 1 of 5 right')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Go there/ })).toBeEnabled()
})

it('a due topic says today, yesterday or how many days ago, never 0 or 1 days', () => {
  const due = (days: number): Suggestion => ({ subject: 'mathematics', topic: 'Decimals', island: 'mathematics_mountains', reason: 'due', detail: { days } })
  for (const [days, text] of [[0, 'Due for revision: practised today'], [1, 'Due for revision: last practised yesterday'], [4, 'Due for revision: last practised 4 days ago']] as const) {
    hook.value = { suggestion: due(days), focus: null, isPending: false }
    const { unmount } = render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <NextActivityCard uid="u1" />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(screen.getByText(text)).toBeInTheDocument()
    unmount()
  }
})

it('Go there sets the focus, travels to the island and opens the world', async () => {
  show()
  fireEvent.click(screen.getByRole('button', { name: /Go there/ }))
  await screen.findByText('the world')
  expect(api.setFocus).toHaveBeenCalledWith('mathematics', 'Fractions', 'weakest')
  expect(usePlace.getState().place).toBe('mathematics_mountains')
})

it('in the world it only sets the focus', async () => {
  show(false)
  fireEvent.click(screen.getByRole('button', { name: /Focus on this/ }))
  await waitFor(() => expect(api.setFocus).toHaveBeenCalledWith('mathematics', 'Fractions', 'weakest'))
  expect(usePlace.getState().place).toBe('greenhaven')
  expect(screen.queryByText('the world')).toBeNull()
})

it('an active focus is shown instead of the button', () => {
  hook.value = { ...hook.value, focus: { subject: 'mathematics', topic: 'Fractions', reason: 'weakest', island: 'mathematics_mountains', expires_at: '2099-01-01T00:00:00Z', left: 3 } }
  show()
  expect(screen.getByText('Focus: Fractions, on Mathematics Mountains')).toBeInTheDocument()
  expect(screen.queryByRole('button')).toBeNull()
})

it('a focus that fails says so instead of travelling', async () => {
  api.setFocus.mockRejectedValue(new Error('Too many focus changes today'))
  show()
  fireEvent.click(screen.getByRole('button', { name: /Go there/ }))
  expect(await screen.findByRole('alert')).toBeInTheDocument()
  expect(usePlace.getState().place).toBe('greenhaven')
})

it('the empty state when there is nothing to suggest', () => {
  hook.value = { suggestion: null, focus: null, isPending: false }
  show()
  expect(screen.getByText('Win a battle to see what to learn next')).toBeInTheDocument()
})

it('a player who has practised but has nothing suggested is not told to win a battle', () => {
  hook.value = { suggestion: null, focus: null, isPending: false, practised: true }
  show()
  expect(screen.getByText('Nothing to suggest right now: keep battling to keep your topics fresh')).toBeInTheDocument()
  expect(screen.queryByText(/Win a battle/)).toBeNull()
})

it('when the topics or rows fail to load, no card shows (never a wrong empty message)', () => {
  hook.value = { suggestion: null, focus: null, isPending: false, isError: true }
  show()
  expect(screen.queryByText('Next for you')).toBeNull()
})
