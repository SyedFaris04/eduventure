// Cloudflare Turnstile for Supabase's bot protection (decision #99). Dormant until VITE_TURNSTILE_SITE_KEY is set.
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
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile missing')))
    s.onerror = () => {
      s.remove()
      reject(new Error('Turnstile did not load'))
    }
    document.head.append(s)
  }).catch((e: unknown) => {
    loading = undefined // let the next attempt try again
    throw e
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
  box.className = 'pointer-events-none fixed inset-0 z-[100] grid place-items-center transition-colors'
  const holder = document.createElement('div')
  holder.className = 'pointer-events-auto'
  box.append(holder)
  document.body.append(box)
  let id: string | undefined
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = (code?: unknown) => reject(new Error(`Turnstile failed ${String(code ?? '')}`))
      id = turnstile.render(holder, {
        sitekey,
        execution: 'execute',
        appearance: 'interaction-only',
        callback: resolve,
        'error-callback': fail,
        'timeout-callback': fail,
        'unsupported-callback': fail,
        'before-interactive-callback': () => {
          box.classList.add('bg-black/40')
          holder.querySelector('iframe')?.focus()
        },
        'after-interactive-callback': () => box.classList.remove('bg-black/40'),
      })
      turnstile.execute(id ?? holder)
    })
  } finally {
    if (id) turnstile.remove(id)
    box.remove()
  }
}
