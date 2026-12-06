import { beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { initI18n } from '../../i18n'
import { TeacherView, type ClassReport } from './TeacherPage'

const native = vi.hoisted(() => ({ value: false }))
vi.mock('@capacitor/core', async (orig) => ({ ...(await orig<object>()), Capacitor: { isNativePlatform: () => native.value } }))

const report: ClassReport = {
  quests: [{ id: 'q1', subject: 'mathematics', topic: 'Fractions', tp: 3, target: 5, due_on: '2099-01-01', finished: 1 }],
  students: [{ student_id: 's1', name: 'Aina', days: 3, questions: 4, correct: 3, quests: [{ quest_id: 'q1', progress: 2 }] }],
}
const view = (props: Partial<React.ComponentProps<typeof TeacherView>>) => {
  const all = {
    session: 'teacher' as const,
    classes: [],
    selected: null,
    report: undefined,
    catalog: [{ subject: 'mathematics', topic: 'Fractions', questions: 12, curriculum: { system: 'KSSR', subject: 'Matematik', years: [4] } }],
    busy: false,
    onCreate: vi.fn(),
    onSelect: vi.fn(),
    onCreateQuest: vi.fn(),
    onDeleteQuest: vi.fn(),
    onRemoveStudent: vi.fn(),
    onArchive: vi.fn(),
    ...props,
  }
  render(
    <MemoryRouter>
      <TeacherView {...all} />
    </MemoryRouter>,
  )
  return all
}

describe('TeacherView', () => {
  beforeAll(async () => {
    await initI18n()
  })

  it('signed out: log in or create an account', () => {
    view({ session: 'none' })
    expect(screen.getByRole('link', { name: 'Log in' }).getAttribute('href')).toBe('/login')
    expect(screen.getByRole('link', { name: 'Create an account' }).getAttribute('href')).toBe('/signup')
  })

  it('a guest is asked for a teacher account', () => {
    view({ session: 'guest' })
    expect(screen.getByText(/teachers need their own account/i)).toBeTruthy()
  })

  it('creates a class', () => {
    const v = view({})
    fireEvent.change(screen.getByLabelText('Class name'), { target: { value: '6 Bestari' } })
    fireEvent.change(screen.getByLabelText('School (optional)'), { target: { value: 'SK Taman' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create class' }))
    expect(v.onCreate).toHaveBeenCalledWith('6 Bestari', 'SK Taman')
  })

  it('lists classes with their code, and opens one', () => {
    const v = view({ classes: [{ id: 'c1', name: '6 Bestari', school: null, code: 'ABCD-EF23', members: 2 }] })
    expect(screen.getByText('ABCD-EF23')).toBeTruthy()
    expect((screen.getByRole('link', { name: /WhatsApp/ }) as HTMLAnchorElement).href).toContain('ABCD-EF23')
    fireEvent.click(screen.getByRole('button', { name: /open 6 Bestari/i }))
    expect(v.onSelect).toHaveBeenCalledWith('c1')
  })

  it('shows the class report and sets a quest', () => {
    const v = view({ classes: [{ id: 'c1', name: '6 Bestari', school: null, code: 'ABCD-EF23', members: 1 }], selected: 'c1', report })
    const table = within(screen.getByRole('table', { name: 'Students' }))
    expect(table.getByText('Aina')).toBeTruthy()
    expect(table.getByText('3 of 4 right')).toBeTruthy()
    expect(table.getByText('2 / 5')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Topic'), { target: { value: 'mathematics|Fractions' } })
    fireEvent.change(screen.getByLabelText('Right answers needed'), { target: { value: '10' } })
    fireEvent.change(screen.getByLabelText('Due'), { target: { value: '2099-02-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Set quest' }))
    expect(v.onCreateQuest).toHaveBeenCalledWith({ subject: 'mathematics', topic: 'Fractions', tp: null, target: 10, due: '2099-02-01' })
    fireEvent.click(screen.getByRole('button', { name: 'Remove Aina' }))
    expect(v.onRemoveStudent).toHaveBeenCalledWith('s1')
  })

  it('the Mastery view shows the grid for a subject and downloads it as a CSV', async () => {
    const mastery = [{ subject_id: 'mathematics', topic: 'Fractions', attempts: 4, correct: 3, mastery: 4 / 6, strength_days: 1, due_at: '2099-01-01T00:00:00Z', last_seen: '2026-12-01T00:00:00Z' }]
    view({ classes: [{ id: 'c1', name: '6 Bestari', school: null, code: 'ABCD-EF23', members: 1 }], selected: 'c1', report: { ...report, students: [{ ...report.students[0], mastery }] } })
    fireEvent.click(screen.getByRole('tab', { name: 'Mastery' }))
    expect(screen.queryByRole('table', { name: 'Students' })).toBeNull()
    expect(screen.getByLabelText('Aina, Fractions: Improving')).toBeTruthy()
    const blobs: Blob[] = []
    URL.createObjectURL = vi.fn((b: Blob) => (blobs.push(b), 'blob:x'))
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toMatch(/^6 Bestari-\d{4}-\d{2}-\d{2}\.csv$/)
    })
    fireEvent.click(screen.getByRole('button', { name: 'Download CSV' }))
    expect(click).toHaveBeenCalledOnce()
    expect(await blobs[0].text()).toContain('Aina,Improving,4,3')
    click.mockRestore()
  })

  it("inside the Android app the CSV button is replaced by a pointer to the website (blob downloads don't work there)", () => {
    native.value = true
    const mastery = [{ subject_id: 'mathematics', topic: 'Fractions', attempts: 4, correct: 3, mastery: 4 / 6, strength_days: 1, due_at: '2099-01-01T00:00:00Z', last_seen: '2026-12-01T00:00:00Z' }]
    view({ classes: [{ id: 'c1', name: '6 Bestari', school: null, code: 'ABCD-EF23', members: 1 }], selected: 'c1', report: { ...report, students: [{ ...report.students[0], mastery }] } })
    fireEvent.click(screen.getByRole('tab', { name: 'Mastery' }))
    expect(screen.queryByRole('button', { name: 'Download CSV' })).toBeNull()
    expect(screen.getByText('To download a CSV, open the teacher page in a web browser.')).toBeTruthy()
    native.value = false
  })
})
