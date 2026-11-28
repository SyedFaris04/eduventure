import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'

const rpc = vi.hoisted(() => vi.fn(async (fn: string) => ({
  data: (fn === 'feedback_inbox' ? [{ id: 4, category: 'bug', rating: 2, preset: 'f05', body: 'The boat froze', screen: '/world', device: 'Android 14', app_version: 'abc1234', age_band: 'teen', status: 'new', created_at: '2026-11-29T01:00:00Z' }] : { id: 1 }) as unknown,
  error: null as { message: string } | null,
})))
vi.mock('../../services/supabase', () => ({ supabase: { rpc } }))

const { FeedbackForm } = await import('./FeedbackForm')
const { FeedbackInbox } = await import('../admin/FeedbackInbox')
const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>)

describe('Send feedback', () => {
  beforeAll(async () => {
    await initI18n()
  })
  afterEach(() => rpc.mockClear())

  it('under-13s pick a type, stars and a ready-made phrase; there is no box to type in', async () => {
    wrap(<FeedbackForm canType={false} screen="/world" />)
    expect(screen.queryByRole('textbox')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /I like something/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Rating 5 of 5' }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Or pick a sentence' }), { target: { value: 'f01' } })
    expect(screen.getByRole('option', { name: 'I love this game!' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('send_feedback', expect.objectContaining({ p_category: 'like', p_rating: 5, p_preset: 'f01', p_body: null, p_screen: '/world' })))
    expect(await screen.findByText(/Thank you/)).toBeTruthy()
  })

  it('13 and over can also type, and Send waits for a type and something to send', async () => {
    wrap(<FeedbackForm canType screen="/home" />)
    const send = screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement
    expect(send.disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /Something is broken/ }))
    expect(send.disabled).toBe(true)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'The boat ride froze' } })
    expect(send.disabled).toBe(false)
    fireEvent.click(send)
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('send_feedback', expect.objectContaining({ p_category: 'bug', p_body: 'The boat ride froze', p_screen: '/home' })))
  })

  it('a refusal from the server is explained kindly, and the message stays', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: 'Too many' } })
    wrap(<FeedbackForm canType screen="/home" />)
    fireEvent.click(screen.getByRole('button', { name: /I have an idea/ }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Another idea' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByText(/a lot of feedback this hour/)).toBeTruthy()
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('Another idea')
  })

  it('admins read new feedback (with the age band, no name) and mark it done', async () => {
    wrap(<FeedbackInbox />)
    expect(await screen.findByText('The boat froze')).toBeTruthy()
    expect(screen.getByText(/teen/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Mark feedback 4 done' }))
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('close_feedback', { p_id: 4 }))
  })
})
