import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Move, Undo2 } from 'lucide-react'
import { Button } from '../../components/ui'
import { useGame } from '../../game/store'
import { CONTROL_IDS, OPACITY, SIZE, useControls, type ControlId, type Layout, type Spot } from './controls'

type Box = { spot: Spot; w: number; h: number } // w, h: the control's unscaled size in pixels
const STEP = 0.02 // an arrow key moves a control 2% of the screen
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Customise controls (decision #79): drag the outlined controls, resize them, make them see-through, then save. */
export function ControlsEditor() {
  const open = useGame((s) => s.customising)
  return open ? <Editor /> : null
}

/** Where each control on screen is now, as a share of the editor's area (which covers the same area as the controls). */
function measure(root: HTMLElement, saved: Layout): Partial<Record<ControlId, Box>> {
  const area = root.getBoundingClientRect()
  const out: Partial<Record<ControlId, Box>> = {}
  root.parentElement?.querySelectorAll<HTMLElement>('[data-control]').forEach((el) => {
    const id = el.dataset.control as ControlId
    const r = el.getBoundingClientRect()
    if (!CONTROL_IDS.includes(id) || !r.width) return
    const size = saved[id]?.size ?? 1
    const spot = saved[id] ?? {
      x: (r.left + r.width / 2 - area.left) / area.width,
      y: (r.top + r.height / 2 - area.top) / area.height,
      size: 1,
      opacity: Number(getComputedStyle(el).opacity) || 1,
    }
    out[id] = { spot, w: r.width / size, h: r.height / size }
  })
  return out
}

function Editor() {
  const { t } = useTranslation()
  const root = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const draft = useControls((s) => s.draft) ?? {}
  const [boxes, setBoxes] = useState<Partial<Record<ControlId, Box>>>({})
  const [selected, setSelected] = useState<ControlId | null>(null)
  const [measureSeq, setMeasureSeq] = useState(0)
  const drag = useRef<{ id: ControlId; pointer: number; dx: number; dy: number } | null>(null)

  // Start from the saved layout; the controls show the draft while the editor is open.
  useLayoutEffect(() => {
    useControls.setState({ draft: { ...useControls.getState().layout } })
    panel.current?.focus() // Settings, which opened the editor, has closed: keyboard focus comes here
    return () => useControls.setState({ draft: null })
  }, [])
  // Measure once the controls stand where the draft puts them (on opening, and after a reset).
  useLayoutEffect(() => {
    if (root.current) setBoxes(measure(root.current, useControls.getState().draft ?? {}))
  }, [measureSeq])

  const close = () => useGame.setState({ customising: false })
  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && useGame.setState({ customising: false })
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  const spotOf = (id: ControlId) => draft[id] ?? boxes[id]!.spot
  /** Changes one control, keeping all of it on screen. */
  const change = (id: ControlId, patch: Partial<Spot>) => {
    const box = boxes[id]
    const area = root.current?.getBoundingClientRect()
    if (!box || !area?.width) return
    const next = { ...spotOf(id), ...patch }
    const hw = Math.min(0.5, (box.w * next.size) / 2 / area.width)
    const hh = Math.min(0.5, (box.h * next.size) / 2 / area.height)
    next.x = clamp(next.x, hw, 1 - hw)
    next.y = clamp(next.y, hh, 1 - hh)
    useControls.setState((s) => ({ draft: { ...s.draft, [id]: next } }))
  }

  const down = (id: ControlId) => (e: PointerEvent<HTMLButtonElement>) => {
    const area = root.current!.getBoundingClientRect()
    const s = spotOf(id)
    setSelected(id)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    drag.current = { id, pointer: e.pointerId, dx: e.clientX - (area.left + s.x * area.width), dy: e.clientY - (area.top + s.y * area.height) }
  }
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d || d.pointer !== e.pointerId) return
    const area = root.current!.getBoundingClientRect()
    change(d.id, { x: (e.clientX - d.dx - area.left) / area.width, y: (e.clientY - d.dy - area.top) / area.height })
  }
  const up = () => {
    drag.current = null
  }
  const nudge = (id: ControlId) => (e: KeyboardEvent) => {
    const [dx, dy] = ({ ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] } as Record<string, number[]>)[e.key] ?? []
    if (dx === undefined) return
    e.preventDefault()
    setSelected(id)
    const s = spotOf(id)
    change(id, { x: s.x + dx, y: s.y + dy })
  }

  const sel = selected && boxes[selected] ? spotOf(selected) : null
  const save = () => {
    useControls.getState().save({ layout: useControls.getState().draft ?? {} })
    close()
  }
  const reset = () => {
    useControls.setState({ draft: {} })
    setSelected(null)
    setMeasureSeq((n) => n + 1)
  }

  return (
    <div ref={root} data-testid="controls-editor" className="pointer-events-auto absolute inset-0 z-40 touch-none bg-ink/25">
      {(Object.keys(boxes) as ControlId[]).map((id) => {
        const s = spotOf(id)
        const box = boxes[id]!
        return (
          <button
            key={id}
            type="button"
            aria-label={t('controls.move', { name: t(`controls.name.${id}`) })}
            aria-pressed={selected === id}
            onClick={() => setSelected(id)}
            onPointerDown={down(id)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onKeyDown={nudge(id)}
            style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, width: box.w * s.size, height: box.h * s.size }}
            className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-2xl border-[3px] ${
              selected === id ? 'border-solid border-gold bg-gold/25' : 'border-dashed border-cream bg-cream/10'
            }`}
          />
        )
      })}

      <section
        ref={panel}
        role="dialog"
        aria-label={t('controls.title')}
        tabIndex={-1}
        className="absolute outline-none top-1/2 left-1/2 z-10 flex w-[min(22rem,92%)] -translate-x-1/2 -translate-y-1/2 flex-col gap-2 rounded-2xl border-4 border-wood bg-cream/95 p-3 shadow-[0_0_0_3px_var(--color-wood-dark)] short:gap-1 short:p-2"
      >
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-wood-dark short:text-base">
          <Move size={18} aria-hidden /> {t('controls.title')}
        </h2>
        <p className="text-xs font-semibold text-wood-dark">{selected ? t(`controls.name.${selected}`) : t('controls.hint')}</p>
        <label className="flex items-center gap-2 text-sm font-semibold short:text-xs">
          <span className="w-24 shrink-0">{t('controls.size')}</span>
          <input
            type="range"
            aria-label={t('controls.size')}
            min={SIZE[0] * 100}
            max={SIZE[1] * 100}
            step={5}
            disabled={!sel}
            value={Math.round((sel?.size ?? 1) * 100)}
            onChange={(e) => selected && change(selected, { size: Number(e.target.value) / 100 })}
            className="min-w-0 flex-1 accent-grass-dark"
          />
          <span className="w-10 text-end">{Math.round((sel?.size ?? 1) * 100)}%</span>
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold short:text-xs">
          <span className="w-24 shrink-0">{t('controls.transparency')}</span>
          <input
            type="range"
            aria-label={t('controls.transparency')}
            min={0}
            max={(1 - OPACITY[0]) * 100}
            step={5}
            disabled={!sel}
            value={Math.round((1 - (sel?.opacity ?? 1)) * 100)}
            onChange={(e) => selected && change(selected, { opacity: 1 - Number(e.target.value) / 100 })}
            className="min-w-0 flex-1 accent-grass-dark"
          />
          <span className="w-10 text-end">{Math.round((1 - (sel?.opacity ?? 1)) * 100)}%</span>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={reset} className="short:min-h-8 short:px-2 short:text-xs">
            <Undo2 size={16} aria-hidden /> {t('controls.reset')}
          </Button>
          <Button variant="secondary" onClick={close} className="ms-auto short:min-h-8 short:px-2 short:text-xs">
            {t('controls.cancel')}
          </Button>
          <Button onClick={save} className="short:min-h-8 short:px-3 short:text-xs">
            {t('controls.save')}
          </Button>
        </div>
      </section>
    </div>
  )
}
