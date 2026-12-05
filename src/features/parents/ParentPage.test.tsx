import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { initI18n } from '../../i18n'
import { ParentView } from './ParentPage'
import { afterLoginPath, peekPendingCode, rememberParentCode, savePendingCode, takePendingCode } from './pendingCode'

const report = { week: [], questions: 20, correct: 15, lessons: 2, strong: ['Fractions'], practise: ['Photosynthesis'], streak: 4, days: 3 }
const view = (props: Partial<React.ComponentProps<typeof ParentView>>) => {
  const all = { session: 'parent' as const, code: '', kids: [], reports: {}, busy: false, classes: {}, onApprove: vi.fn(), onSetLimit: vi.fn(), onSetVisible: vi.fn(), onSetBoardWriting: vi.fn(), onSetFriendChat: vi.fn(), onRemove: vi.fn(), onRemoveClass: vi.fn(), ...props }
  render(
    <MemoryRouter>
      <ParentView {...all} />
    </MemoryRouter>,
  )
  return all
}

describe('ParentView', () => {
  beforeAll(async () => {
    await initI18n()
  })

  it('signed out: log in or create a parent account', () => {
    view({ session: 'none', code: 'ABCD-EF23' })
    expect(screen.getByRole('link', { name: 'Log in' }).getAttribute('href')).toBe('/login')
    expect(screen.getByRole('link', { name: 'Create a parent account' }).getAttribute('href')).toBe('/signup')
  })

  it("on the child's own phone: asks for the parent's phone and never signs out", () => {
    view({ session: 'guest', code: 'ABCD-EF23' })
    expect(screen.getByText(/open this link on your own phone/i)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /log out|sign out/i })).toBeNull()
  })

  it('approves only after the confirmation is ticked', () => {
    const v = view({ code: 'ABCD-EF23' })
    const approve = screen.getByRole('button', { name: 'Approve' }) as HTMLButtonElement
    expect(approve.disabled).toBe(true)
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(approve)
    expect(v.onApprove).toHaveBeenCalledWith('ABCD-EF23')
  })

  it("shows each child's week, limit and remove", () => {
    const v = view({ kids: [{ child_id: 'c1', name: 'Aina', daily_limit: null }], reports: { c1: report } })
    expect(screen.getByText('Aina')).toBeTruthy()
    expect(screen.getByText('15 of 20 questions right')).toBeTruthy()
    expect(screen.getByText('Fractions')).toBeTruthy()
    fireEvent.change(screen.getByRole('combobox', { name: 'Daily play limit' }), { target: { value: '60' } })
    expect(v.onSetLimit).toHaveBeenCalledWith('c1', 60)
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(v.onRemove).toHaveBeenCalledWith('c1')
  })
})

describe('ParentView topics', () => {
  beforeAll(async () => {
    await initI18n()
  })
  it('shows an estimated TP per topic, labelled as an estimate', () => {
    const topics = [
      { subject: 'mathematics', topic: 'Fractions', answers: 8, tp: 3 },
      { subject: 'science', topic: 'Plants', answers: 2, tp: null },
    ]
    view({ kids: [{ child_id: 'c1', name: 'Aina', daily_limit: null }], reports: { c1: { ...report, topics } } })
    const table = within(screen.getByRole('table'))
    expect(table.getByText('Fractions')).toBeTruthy()
    expect(table.getByText('TP3')).toBeTruthy()
    expect(screen.getByText('Not enough practice yet')).toBeTruthy()
    expect(screen.getByText(/not your child.s official school \(PBD\) level/i)).toBeTruthy()
  })
})

describe('ParentView mastery', () => {
  beforeAll(async () => {
    await initI18n()
  })

  it("a child's card shows mastery by subject and what's next", () => {
    const row = (topic: string, attempts: number, correct: number) =>
      ({ subject_id: 'mathematics', topic, attempts, correct, mastery: (correct + 1) / (attempts + 2), strength_days: 1, due_at: '2099-01-01T00:00:00Z', last_seen: '2026-12-01T00:00:00Z' })
    const open = (topic: string) => ({ subject: 'mathematics', topic, island: 'mathematics_mountains', questions: 5, objectives: [] })
    view({ kids: [{ child_id: 'c1', name: 'Aina', daily_limit: null }], reports: { c1: { ...report, mastery: [row('Addition', 5, 1), row('Place value', 1, 1)], available: [open('Place value'), open('Addition')] } } })
    expect(within(screen.getByRole('list', { name: 'Mathematics' })).getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('Mastery by subject')).toBeTruthy()
    expect(screen.getByText('Next for Aina: Addition')).toBeTruthy()
  })
})

describe('ParentView classes', () => {
  beforeAll(async () => {
    await initI18n()
  })
  it("lists the child's classes and can take the child out", () => {
    const v = view({ kids: [{ child_id: 'c1', name: 'Aina', daily_limit: null }], classes: { c1: [{ class_id: 'k1', name: '6 Bestari', school: 'SK Taman' }] } })
    expect(screen.getByText('6 Bestari')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Take Aina out of 6 Bestari' }))
    expect(v.onRemoveClass).toHaveBeenCalledWith('c1', 'k1')
  })
})

describe('pending parent code', () => {
  beforeEach(() => localStorage.clear())
  it('survives a log-in round trip, then is used once', () => {
    savePendingCode('ABCD-EF23')
    expect(peekPendingCode()).toBe('ABCD-EF23')
    expect(takePendingCode()).toBe('ABCD-EF23')
    expect(takePendingCode()).toBeNull()
  })
  it("is forgotten on the child's own phone, so the child is not sent to the parent page", () => {
    rememberParentCode('ABCD-EF23', 'none')
    expect(peekPendingCode()).toBe('ABCD-EF23')
    rememberParentCode('ABCD-EF23', 'guest')
    expect(peekPendingCode()).toBeNull()
    expect(afterLoginPath()).toBe('/home')
  })

  it('a parent can stop other players seeing their child', () => {
    const v = view({ kids: [{ child_id: 'c1', name: 'Aina', daily_limit: null, visible: true }], reports: {} })
    const box = screen.getByRole('checkbox', { name: 'Let other players see this child' }) as HTMLInputElement
    expect(box.checked).toBe(true)
    fireEvent.click(box)
    expect(v.onSetVisible).toHaveBeenCalledWith('c1', false)
  })

  it('a parent can stop their child writing on camp boards', () => {
    const v = view({ kids: [{ child_id: 'c1', name: 'Aina', daily_limit: null, visible: true, board_writing: true }], reports: {} })
    const box = screen.getByRole('checkbox', { name: 'Can write on camp boards' }) as HTMLInputElement
    expect(box.checked).toBe(true)
    fireEvent.click(box)
    expect(v.onSetBoardWriting).toHaveBeenCalledWith('c1', false)
  })

  it('a parent can turn off chat with friends', () => {
    const v = view({ kids: [{ child_id: 'c1', name: 'Aina', daily_limit: null, visible: true, board_writing: true, friend_chat: true }], reports: {} })
    fireEvent.click(screen.getByRole('checkbox', { name: /Friend chat/ }))
    expect(v.onSetFriendChat).toHaveBeenCalledWith('c1', false)
  })
})
