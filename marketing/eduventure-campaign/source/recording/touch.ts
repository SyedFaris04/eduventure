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

// A mouse pointer for website shots (headless screencasts show none): an arrow that follows the mouse and a ring on click.
export const SHOW_CURSOR = () => {
  addEventListener('DOMContentLoaded', () => {
    const arrow = document.createElement('div')
    arrow.innerHTML = '<svg width="34" height="44" viewBox="0 0 17 22"><path d="M1 1 L1 17 L5 13 L8 20 L11 19 L8 12 L14 12 Z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>'
    arrow.style.cssText = 'position:fixed;z-index:100000;left:-60px;top:-60px;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))'
    const ring = document.createElement('div')
    ring.style.cssText = 'position:fixed;z-index:99999;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;border:4px solid rgba(255,215,90,.95);pointer-events:none;opacity:0;transition:opacity .35s,transform .35s'
    document.body.append(ring, arrow)
    addEventListener('mousemove', (e) => Object.assign(arrow.style, { left: `${e.clientX - 2}px`, top: `${e.clientY - 2}px` }), true)
    addEventListener('mousedown', (e) => {
      Object.assign(ring.style, { left: `${e.clientX}px`, top: `${e.clientY}px`, opacity: '1', transform: 'scale(.6)' })
      requestAnimationFrame(() => Object.assign(ring.style, { opacity: '0', transform: 'scale(1.6)' }))
    }, true)
  })
}
