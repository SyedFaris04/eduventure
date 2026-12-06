import { beforeAll, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'

vi.mock('../authentication/useSession', () => ({ useSession: () => ({ session: { user: { id: 'u' } } }) }))
const { MissionNotes } = await import('./BattlePanel')

const show = (cached?: object[]) => {
  const client = new QueryClient()
  if (cached) client.setQueryData(['missions', 'u'], cached)
  return render(
    <QueryClientProvider client={client}>
      <MissionNotes ids={['d_island_2']} />
    </QueryClientProvider>,
  )
}

beforeAll(async () => {
  await initI18n()
})

it("names a finished island mission with its target and island (decision #92)", () => {
  show([{ id: 'm1', template_id: 'd_island_2', period: 'daily', target: 2, island: 'science_island', subject: null, festival: null }])
  expect(screen.getByText(/Defeat 2 monsters on Science Island/)).toBeTruthy()
})

it('never shows raw placeholders when the missions are not loaded', () => {
  const { container } = show()
  expect(container.textContent).not.toMatch(/\{\{/)
  expect(container.textContent).toMatch(/Mission complete/)
})
