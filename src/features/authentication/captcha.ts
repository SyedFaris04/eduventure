// Cloudflare Turnstile for Supabase's bot protection (decision #99). Dormant until VITE_TURNSTILE_SITE_KEY is set.
import i18n from 'i18next'
import { buttonClasses } from '../../components/ui'
import { LANGUAGES } from '../../i18n'

const LOAD_LIMIT_MS = 15_000 // a stalled connection must not leave the sign-in button loading for minutes
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

type TurnstileApi = {
  render(el: HTMLElement, options: Record<string, unknown>): string | undefined
  execute(widget: string | HTMLElement): void
  remove(widget: string): void
}
declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

let loading: Promise<TurnstileApi> | undefined

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SCRIPT
    s.async = true
    const fail = (why: string) => {
      clearTimeout(timer)
      s.remove()
      reject(new Error(why))
    }
    const timer = setTimeout(() => fail('Turnstile took too long to load'), LOAD_LIMIT_MS)
    s.onload = () => {
      clearTimeout(timer)
      if (window.turnstile) resolve(window.turnstile)
      else fail('Turnstile missing')
    }
    s.onerror = () => fail('Turnstile did not load')
    document.head.append(s)
  }).finally(() => {
    loading = undefined // settled: a later attempt reuses window.turnstile or, after a failure, tries again
  })
  return loading
}

/**
 * A fresh single-use token for one sign-in call, or undefined when the CAPTCHA is not set up.
 * The widget is invisible unless Cloudflare wants a click; then it shows, centred over a dimmed screen.
 */
export async function captchaToken(): Promise<string | undefined> {
  const sitekey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
  if (!sitekey) return undefined
  const turnstile = await loadTurnstile()
  const box = document.createElement('div')
  box.className = 'pointer-events-none fixed inset-0 z-[100] grid place-items-center'
  const panel = document.createElement('div')
  panel.className = 'pointer-events-auto flex flex-col items-center gap-2'
  panel.tabIndex = -1
  const holder = document.createElement('div')
  panel.append(holder)
  box.append(panel)
  document.body.append(box)
  let id: string | undefined
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = (code?: unknown) => reject(new Error(`Turnstile failed ${String(code ?? '')}`))
      // Cloudflare wants a click: block the page behind (a tap there could start another sign-in) and offer a way out.
      const cancel = document.createElement('button')
      cancel.type = 'button'
      cancel.className = buttonClasses('secondary', 'md')
      cancel.textContent = i18n.t('auth.captchaCancel')
      cancel.onclick = () => fail('cancelled')
      // Keyboard and screen readers too: the page behind goes inert and focus moves to the box, so the next Tab
      // lands on Cloudflare's checkbox (its frame is out of our reach), then Cancel.
      const interactive = (on: boolean) => {
        box.classList.toggle('pointer-events-none', !on)
        box.classList.toggle('bg-black/40', on)
        document.getElementById('root')?.toggleAttribute('inert', on)
        if (on) {
          panel.setAttribute('role', 'dialog')
          panel.setAttribute('aria-modal', 'true')
          panel.setAttribute('aria-label', i18n.t('auth.captchaTitle'))
          panel.append(cancel)
          panel.focus()
        } else {
          for (const a of ['role', 'aria-modal', 'aria-label']) panel.removeAttribute(a)
          cancel.remove()
        }
      }
      id = turnstile.render(holder, {
        sitekey,
        execution: 'execute',
        appearance: 'interaction-only',
        language: LANGUAGES.some((l) => l.code === i18n.language) ? i18n.language : 'auto', // the game's, not the browser's
        callback: resolve,
        'error-callback': fail,
        'timeout-callback': fail,
        'unsupported-callback': fail,
        'before-interactive-callback': () => interactive(true),
        'after-interactive-callback': () => interactive(false),
      })
      turnstile.execute(id ?? holder)
    })
  } finally {
    if (id) turnstile.remove(id)
    box.remove()
    document.getElementById('root')?.removeAttribute('inert')
  }
}
