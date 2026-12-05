import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { initI18n } from '../../i18n'
import { WelcomePage } from './WelcomePage'

// The 3D hero's chunk fails to download (a patchy phone network, or an old tab after a release).
const tried = vi.hoisted(() => ({ hero: false }))
vi.mock('./HeroScene', () => {
  tried.hero = true
  throw new Error('Failed to fetch dynamically imported module')
})

const getContext = HTMLCanvasElement.prototype.getContext
beforeAll(async () => {
  await initI18n()
  // A device that would get the 3D hero.
  vi.stubGlobal('WebGLRenderingContext', function WebGLRenderingContext() {})
  vi.spyOn(navigator, 'hardwareConcurrency', 'get').mockReturnValue(8)
  HTMLCanvasElement.prototype.getContext = (() => ({})) as unknown as typeof getContext
})
afterAll(() => {
  HTMLCanvasElement.prototype.getContext = getContext
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('keeps the welcome page when the 3D hero fails to load', async () => {
  render(
    <MemoryRouter>
      <WelcomePage />
    </MemoryRouter>,
  )
  await vi.waitFor(() => expect(tried.hero).toBe(true))
  await new Promise((r) => setTimeout(r, 500)) // let the failed import reach React
  expect(screen.getByRole('button', { name: /Start Your Adventure/ })).toBeEnabled()
})
