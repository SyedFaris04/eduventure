import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'
import type { CatalogTopic } from './TeacherPage'

const state = vi.hoisted(() => ({ rpc: vi.fn() }))
vi.mock('../../services/supabase', () => ({ supabase: { rpc: state.rpc } }))
const { ClassChallenge } = await import('./ClassChallenge')

const CATALOG: CatalogTopic[] = [
  { subject: 'science', topic: 'Plants', questions: 12, curriculum: null },
  { subject: 'mathematics', topic: 'Fractions', questions: 9, curriculum: null },
]
const live = {
  id: 'class_abc', kind: 'together', subject: 'science', topic: null, target: 20, starts_at: '2026-12-09T04:00:00Z', ends_at: '2026-12-16T04:00:00Z',
  status: 'live', total: 7,
  students: [{ student_id: 's1', name: 'Aina', progress: 4, done: true }, { student_id: 's2', name: null, progress: 1, done: false }],
}
const show = (students = 4) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ClassChallenge classId="c1" studentCount={students} catalog={CATALOG} />
    </QueryClientProvider>,
  )
const serve = (challenge: unknown, start: { data: unknown; error: unknown } = { data: live, error: null }) =>
  state.rpc.mockImplementation(async (fn: string) =>
    fn === 'class_challenge' ? { data: challenge, error: null } : fn === 'start_class_challenge' ? start : { data: null, error: null },
  )

describe('the class challenge card', () => {
  beforeAll(async () => {
    await initI18n()
  })
  afterEach(() => state.rpc.mockReset())

  it("no challenge yet: the form, with everyone's challenge and 15 by default; a class goal's default follows the class size", async () => {
    serve(null)
    show(4)
    expect(((await screen.findByRole('radio', { name: "Everyone's challenge" })) as HTMLInputElement).checked).toBe(true)
    expect((screen.getByRole('spinbutton', { name: /Target/ }) as HTMLInputElement).value).toBe('15')
    fireEvent.click(screen.getByRole('radio', { name: 'Class goal' }))
    expect((screen.getByRole('spinbutton', { name: /Target/ }) as HTMLInputElement).value).toBe('40')
  })

  it('a small class gets a class-goal default of at least 10', async () => {
    serve(null)
    show(0)
    fireEvent.click(await screen.findByRole('radio', { name: 'Class goal' }))
    expect((screen.getByRole('spinbutton', { name: /Target/ }) as HTMLInputElement).value).toBe('10')
  })

  it('Start sends the chosen kind, subject, topic, target and length', async () => {
    serve(null)
    show(4)
    fireEvent.click(await screen.findByRole('radio', { name: 'Class goal' }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Subject' }), { target: { value: 'science' } })
    fireEvent.change(screen.getByRole('combobox', { name: 'Topic' }), { target: { value: 'Plants' } })
    fireEvent.click(screen.getByRole('radio', { name: '2 weeks' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start the challenge' }))
    await waitFor(() =>
      expect(state.rpc).toHaveBeenCalledWith('start_class_challenge', { p_class: 'c1', p_kind: 'together', p_subject: 'science', p_topic: 'Plants', p_target: 40, p_days: 14 }),
    )
  })

  it("a live class goal shows the class total, each student's share, and End now", async () => {
    serve(live)
    show(2)
    expect(await screen.findByText('Class: 7 of 20')).toBeTruthy()
    expect(screen.getByText('Aina')).toBeTruthy()
    expect(screen.getByText('4 right')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'End now' }))
    await waitFor(() => expect(state.rpc).toHaveBeenCalledWith('end_class_challenge', { p_event: 'class_abc' }))
  })

  it("the server's refusal shows in the teacher's words", async () => {
    serve(null, { data: null, error: { message: 'This class already has a challenge on' } })
    show(4)
    fireEvent.click(await screen.findByRole('button', { name: 'Start the challenge' }))
    expect(await screen.findByText('This class already has a challenge on.')).toBeTruthy()
  })
})
