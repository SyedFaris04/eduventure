import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const tables = vi.hoisted(() => ({
  courses: [{ id: 'python-basics', kind: 'code' }],
  lessons: [
    { id: 'py-1', course_id: 'python-basics', unit_index: 1, unit_title: 'Start', lesson_index: 1, title: 'Hello', objective: 'Print', status: 'approved', version: 1 },
    { id: 'py-2', course_id: 'python-basics', unit_index: 1, unit_title: 'Start', lesson_index: 2, title: 'Names', objective: 'Variables', status: 'approved', version: 1 },
    { id: 'py-3', course_id: 'python-basics', unit_index: 2, unit_title: 'Loops', lesson_index: 1, title: 'For', objective: 'Loop', status: 'published', version: 1 },
  ],
  lesson_steps: [],
  lesson_step_keys: [],
}))
const rpc = vi.hoisted(() => vi.fn(async () => ({ data: null, error: null })))
vi.mock('../../services/supabase', () => ({
  supabase: { rpc, from: (t: keyof typeof tables) => ({ select: async () => ({ data: tables[t], error: null }) }) },
}))

const { LessonReview } = await import('./LessonReview')
const show = (isAdmin: boolean) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LessonReview isAdmin={isAdmin} />
    </QueryClientProvider>,
  )

describe('LessonReview', () => {
  afterEach(() => rpc.mockClear())

  it('shows how many lessons are published', async () => {
    show(true)
    expect(await screen.findByText('1 of 3 lessons published')).toBeTruthy()
  })

  it("publishes a unit's approved lessons in one click", async () => {
    show(true)
    fireEvent.click(await screen.findByRole('button', { name: 'Publish unit (2)' }))
    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(2))
    expect(rpc).toHaveBeenCalledWith('review_lesson', { p_id: 'py-1', p_action: 'publish', p_note: '' })
    expect(rpc).toHaveBeenCalledWith('review_lesson', { p_id: 'py-2', p_action: 'publish', p_note: '' })
  })

  it('offers publishing to admins only', async () => {
    show(false)
    await screen.findByText('1 of 3 lessons published')
    expect(screen.queryByRole('button', { name: /Publish unit/ })).toBeNull()
  })
})
