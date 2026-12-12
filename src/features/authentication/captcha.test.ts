import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, within } from '@testing-library/react'
import i18n from 'i18next'
import { captchaToken } from './captcha'

type Opts = Record<string, unknown> & { [k: string]: unknown }
const call = (o: Opts, name: string, ...a: unknown[]) => (o[name] as (...x: unknown[]) => void)(...a)

function fakeTurnstile(onExecute: (o: Opts) => void) {
  let opts: Opts = {}
  const t = {
    render: vi.fn((_el: HTMLElement, o: Opts) => {
      opts = o
      return 'w1'
    }),
    execute: vi.fn(() => onExecute(opts)),
    remove: vi.fn(),
  }
  window.turnstile = t
  return t
}

describe('captchaToken', () => {
  // The app starts i18n before any sign-in can happen.
  beforeAll(() => i18n.init({ lng: 'en', resources: { en: { translation: { auth: { captchaTitle: 'Quick check', captchaCancel: 'Cancel' } } } } }))
  let before: number
  let root: HTMLElement
  beforeEach(() => {
    root = document.getElementById('root') ?? Object.assign(document.createElement('div'), { id: 'root' })
    if (!root.isConnected) document.body.append(root)
    before = document.body.children.length
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    delete window.turnstile
    document.head.querySelectorAll('script').forEach((s) => s.remove())
  })

  it('returns undefined and adds nothing when no site key is set', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '')
    await expect(captchaToken()).resolves.toBeUndefined()
    expect(document.body.children.length).toBe(before)
    expect(document.head.querySelector('script')).toBeNull()
  })

  it('returns the token from the widget and removes it', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'site-key')
    const t = fakeTurnstile((o) => call(o, 'callback', 'tok'))
    await expect(captchaToken()).resolves.toBe('tok')
    expect(t.render).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ sitekey: 'site-key', execution: 'execute', appearance: 'interaction-only' }),
    )
    expect(t.remove).toHaveBeenCalledWith('w1')
    expect(document.body.children.length).toBe(before)
  })

  it('fails when the widget errors, and removes it', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'site-key')
    const t = fakeTurnstile((o) => call(o, 'error-callback', '600010'))
    await expect(captchaToken()).rejects.toThrow()
    expect(t.remove).toHaveBeenCalledWith('w1')
    expect(document.body.children.length).toBe(before)
  })

  it('fails when the script cannot load, and tries again next time', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'site-key')
    const first = captchaToken()
    const script = document.head.querySelector<HTMLScriptElement>('script[src*="challenges.cloudflare.com/turnstile"]')
    expect(script).not.toBeNull()
    script!.dispatchEvent(new Event('error'))
    await expect(first).rejects.toThrow()
    expect(document.body.children.length).toBe(before)

    const second = captchaToken()
    expect(document.head.querySelectorAll('script[src*="turnstile"]').length).toBe(1) // a fresh attempt, not the dead one
    fakeTurnstile((o) => call(o, 'callback', 'tok2'))
    document.head.querySelector('script')!.dispatchEvent(new Event('load'))
    await expect(second).resolves.toBe('tok2')
  })

  it('while Cloudflare asks for a click, the page behind is blocked and Cancel ends the attempt', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'site-key')
    const t = fakeTurnstile((o) => call(o, 'before-interactive-callback'))
    const attempt = captchaToken()
    const settled = expect(attempt).rejects.toThrow()
    await vi.waitFor(() => expect(document.body.children.length).toBe(before + 1))
    const overlay = document.body.lastElementChild as HTMLElement
    expect(overlay.classList.contains('pointer-events-none')).toBe(false) // taps can't reach the page behind
    fireEvent.click(within(overlay).getByRole('button'))
    await settled
    expect(t.remove).toHaveBeenCalledWith('w1')
    expect(document.body.children.length).toBe(before)
  })

  it('gives up when the script neither loads nor fails, and tries again next time', async () => {
    vi.useFakeTimers()
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'site-key')
    const settled = expect(captchaToken()).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(15_000)
    await settled
    expect(document.head.querySelector('script[src*="turnstile"]')).toBeNull()
    void captchaToken().catch(() => {})
    expect(document.head.querySelectorAll('script[src*="turnstile"]').length).toBe(1)
  })

  it('while the box asks for a click, the keyboard reaches only it: the page behind is inert and focus moves to the box', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'site-key')
    fakeTurnstile((o) => call(o, 'before-interactive-callback'))
    const attempt = captchaToken()
    const settled = expect(attempt).rejects.toThrow()
    await vi.waitFor(() => expect(document.body.children.length).toBe(before + 1))
    const overlay = document.body.lastElementChild as HTMLElement
    expect(root.hasAttribute('inert')).toBe(true)
    const dialog = within(overlay).getByRole('dialog')
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.getAttribute('aria-label')).toBe('Quick check')
    expect(document.activeElement).toBe(dialog) // the next Tab lands on Cloudflare's checkbox, then Cancel
    fireEvent.click(within(overlay).getByRole('button'))
    await settled
    expect(root.hasAttribute('inert')).toBe(false)
  })

  it("the box speaks the game's language, not the browser's", async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'site-key')
    await i18n.changeLanguage('ms')
    const t = fakeTurnstile((o) => call(o, 'callback', 'tok'))
    await captchaToken()
    expect(t.render).toHaveBeenCalledWith(expect.any(HTMLElement), expect.objectContaining({ language: 'ms' }))
    await i18n.changeLanguage('xx')
    await captchaToken()
    expect(t.render).toHaveBeenLastCalledWith(expect.any(HTMLElement), expect.objectContaining({ language: 'auto' }))
    await i18n.changeLanguage('en')
  })
})
