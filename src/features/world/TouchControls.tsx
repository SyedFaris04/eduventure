import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Axe, ClipboardList, Crown, Gift, Hammer, Leaf, MessageCircle, Pickaxe, Swords } from 'lucide-react'
import { BUILDING_ICON } from '../production/buildingIcons'
import { pressInteract, useGame } from '../../game/store'
import { touchScreen, useMoveMode } from './moveMode'

/**
 * Virtual joystick (touch screens, when the player moves with it). It floats: the pad appears wherever the thumb
 * lands in the bottom corner and follows a thumb that drags past its edge. Writes a screen-space vector the game
 * reads every frame. Between touches it rests, faint, in the corner as a hint.
 */
export function Joystick() {
  const { t } = useTranslation()
  const zone = useRef<HTMLDivElement>(null)
  const base = useRef<HTMLDivElement>(null)
  const [pad, setPad] = useState<{ x: number; y: number } | null>(null) // the pad's centre, in the zone
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const finger = useRef<number | null>(null) // the thumb steering; other fingers in the corner are ignored
  const [touch] = useState(touchScreen)
  const mode = useMoveMode((s) => s.mode)
  const building = useGame((s) => s.build.open) // building taps the ground to place things, corner included

  const hidden = !touch || mode !== 'stick' || building
  // Hidden or gone mid-press (the lift never arrives): let go, so the hero stops and the next touch steers again.
  useEffect(
    () => () => {
      finger.current = null
      setPad(null)
      setKnob({ x: 0, y: 0 })
      useGame.setState({ stick: { x: 0, y: 0 } })
    },
    [hidden],
  )
  if (hidden) return null

  // How far the knob travels: 48 px on the 128 px pad, less on the phone's smaller one.
  const reach = () => (base.current?.offsetWidth || 128) * 0.375
  const move = (e: PointerEvent, from: { x: number; y: number }) => {
    const rect = zone.current!.getBoundingClientRect()
    const R = reach()
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    let x = px - from.x
    let y = py - from.y
    const d = Math.hypot(x, y)
    let centre = from
    if (d > R) {
      // Past the edge: drag the pad along behind the thumb.
      x = (x / d) * R
      y = (y / d) * R
      centre = { x: px - x, y: py - y }
    }
    setPad(centre)
    setKnob({ x, y })
    useGame.setState({ stick: d < 8 ? { x: 0, y: 0 } : { x: x / R, y: y / R } })
  }
  const end = (e: PointerEvent) => {
    if (e.pointerId !== finger.current) return
    finger.current = null
    setPad(null)
    setKnob({ x: 0, y: 0 })
    useGame.setState({ stick: { x: 0, y: 0 } })
  }

  return (
    <div
      ref={zone}
      data-testid="stick-zone"
      role="presentation"
      aria-label={t('world.joystick')}
      onPointerDown={(e) => {
        if (finger.current !== null) return
        finger.current = e.pointerId
        e.currentTarget.setPointerCapture?.(e.pointerId)
        const rect = e.currentTarget.getBoundingClientRect()
        const at = { x: e.clientX - rect.left, y: e.clientY - rect.top }
        setPad(at)
        move(e, at)
      }}
      onPointerMove={(e) => pad && e.pointerId === finger.current && e.buttons && move(e, pad)}
      onPointerUp={end}
      onPointerCancel={end}
      className="pointer-events-auto absolute start-0 bottom-0 z-[5] h-[55%] w-[42%] touch-none"
    >
      <div
        ref={base}
        data-testid="stick-pad"
        style={pad ? { left: `${pad.x}px`, top: `${pad.y}px` } : undefined}
        className={`absolute grid size-32 place-items-center rounded-full border-[3px] border-wood/70 bg-cream/45 short:size-24 ${
          pad ? '-translate-x-1/2 -translate-y-1/2' : 'start-5 bottom-5 opacity-50 short:start-3 short:bottom-3'
        }`}
      >
        <div
          className="size-14 rounded-full border-[3px] border-wood-dark bg-gradient-to-b from-cream to-path shadow-[0_3px_0_var(--color-wood-dark)] short:size-10"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>
    </div>
  )
}

/** Interact: a big button on touch screens, a key hint on desktop. Hidden when there is nothing nearby. */
export function InteractButton() {
  const { t } = useTranslation()
  const prompt = useGame((s) => s.prompt)
  const busy = useGame((s) => Boolean(s.dialogue || s.battle || s.boss || s.workbench || s.board || s.building))
  if (!prompt || busy) return null
  const label =
    prompt.kind === 'npc' ? t('world.talkTo', { name: t(`npc.${prompt.id}.name`) })
    : prompt.kind === 'boss' ? t('world.challenge', { name: t('boss.name') })
    : prompt.kind === 'monster' ? t('world.battle', { name: t(`monsters.${prompt.monster}.name`) })
    : prompt.kind === 'chest' ? t('treasure.open')
    : prompt.kind === 'building' ? t(`production.name.${prompt.id}`)
    : prompt.kind === 'harvest' ? t(`harvest.action.${prompt.material}`)
    : prompt.kind === 'board' ? t('board.prompt')
    : t('harvest.useWorkbench')
  const Icon =
    prompt.kind === 'npc' ? MessageCircle
    : prompt.kind === 'boss' ? Crown
    : prompt.kind === 'monster' ? Swords
    : prompt.kind === 'workbench' ? Hammer
    : prompt.kind === 'board' ? ClipboardList
    : prompt.kind === 'chest' ? Gift
    : prompt.kind === 'building' ? BUILDING_ICON[prompt.id]
    : prompt.material === 'wood' ? Axe
    : prompt.material === 'herbs' ? Leaf
    : Pickaxe

  return (
    <button
      type="button"
      onClick={pressInteract}
      className="pointer-events-auto absolute end-5 bottom-6 z-10 flex items-center gap-2 rounded-full border-[3px] border-wood-dark bg-gradient-to-b from-gold to-path-dark px-5 py-3 font-display text-lg font-semibold short:start-auto short:end-3 short:bottom-3 short:translate-x-0 short:px-4 short:py-2 short:text-base short:rtl:translate-x-0 text-ink shadow-[0_4px_0_var(--color-wood-dark)] active:translate-y-0.5 md:start-1/2 md:end-auto md:-translate-x-1/2 md:rtl:translate-x-1/2"
    >
      <Icon size={22} aria-hidden /> {label}
      <kbd className="hidden rounded-md border-2 border-wood-dark bg-cream px-1.5 text-sm md:inline">E</kbd>
    </button>
  )
}
