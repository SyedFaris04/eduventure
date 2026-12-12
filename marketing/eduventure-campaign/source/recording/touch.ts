// Like a phone's "show taps" developer option: a soft circle where the finger is, so viewers see the touch.
export const SHOW_TOUCHES = () => {
  addEventListener('DOMContentLoaded', () => {
    const dot = document.createElement('div')
    dot.style.cssText = 'position:fixed;z-index:99999;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid rgba(255,255,255,.9);box-shadow:0 0 12px rgba(0,0,0,.35);pointer-events:none;display:none'
    document.body.appendChild(dot)
    const at = (e: PointerEvent) => Object.assign(dot.style, { left: `${e.clientX}px`, top: `${e.clientY}px` })
    addEventListener('pointerdown', (e) => (at(e), (dot.style.display = 'block')), true)
    addEventListener('pointermove', (e) => e.buttons && at(e), true)
    addEventListener('pointerup', () => setTimeout(() => (dot.style.display = 'none'), 450), true)
  })
}
