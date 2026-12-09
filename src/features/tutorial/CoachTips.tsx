import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Footprints, Hand, Lightbulb, RotateCw, Swords, TreePine } from 'lucide-react'
import { useGame } from '../../game/store'
import type { Point } from '../../game/iso'
import { useCamera } from '../../world3d/cameraStore'
import { useStoryStore } from '../story/storyApi'
import { touchScreen, useMoveMode } from '../world/moveMode'
import { useControls } from '../world/controls'
import { nextTip, seeTip, skipTips, useTips, type TipId } from './tips'

const ICON: Record<TipId, typeof Lightbulb> = { move: Footprints, camera: RotateCw, talk: Hand, fight: Swords, harvest: TreePine }

/**
 * One short tip at a time for a new player, with the controls of this device. Doing the thing finishes the tip;
 * "Got it" and "Skip tips" are always there (brief, part 2.2).
 */
export function CoachTips() {
  const { t } = useTranslation()
  const seen = useTips((s) => s.seen)
  const story = useStoryStore((s) => s.state)
  const prompt = useGame((s) => s.prompt?.kind ?? null)
  const moveMode = useMoveMode((s) => s.mode)
  const stickMoved = useControls((s) => Boolean(s.layout.joystick)) // no longer in the bottom-left corner
  const paused = useGame((s) => Boolean(s.dialogue || s.battle || s.boss || s.coop || s.lore || s.jetty || s.settings || s.customising || s.workbench || s.board || s.travel))
  const player = useGame((s) => s.player)
  const tip = nextTip({ seen, tutorial: Boolean(story) && !story!.done.includes('gh_arrival'), supplies: story?.quest?.id === 'gh_supplies', prompt, paused })

  // Walking a few tiles finishes the walking tip. Only small steps add up: arriving (a jump from 0,0 to the spawn
  // point, or off the boat) isn't walking.
  const walk = useRef<{ last: Point | null; total: number }>({ last: null, total: 0 })
  useEffect(() => {
    if (tip !== 'move') return
    const w = walk.current
    if (w.last) {
      const d = Math.hypot(player.x - w.last.x, player.y - w.last.y)
      if (d < 2) w.total += d
    }
    w.last = player
    if (w.total >= 3) seeTip('move')
  }, [tip, player])

  // Talking, battling, harvesting or turning the camera shows the player knows how.
  useEffect(() => {
    const offGame = useGame.subscribe((s, prev) => {
      if (s.dialogue && !prev.dialogue) seeTip('talk')
      if ((s.battle && !prev.battle) || (s.boss && !prev.boss)) seeTip('fight')
      if (s.slashReq && s.slashReq !== prev.slashReq) seeTip('harvest')
    })
    const offCamera = useCamera.subscribe((s, prev) => {
      if (s.yaw !== prev.yaw || s.distance !== prev.distance) seeTip('camera')
    })
    return () => {
      offGame()
      offCamera()
    }
  }, [])

  if (!tip) return null
  const Icon = ICON[tip]
  return (
    <div className="pointer-events-auto absolute end-[7.75rem] top-3 z-10 w-[min(22rem,40vw)] short:end-[7.5rem] short:top-2">
      <div role="status" className="flex items-start gap-2 rounded-2xl border-[3px] border-wood-dark bg-cream/95 p-2.5 shadow-[0_4px_0_var(--color-wood-dark)] short:p-1.5">
        <Icon size={22} className="mt-0.5 shrink-0 text-wood-dark short:size-5" aria-hidden />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 short:gap-1">
          <p className="text-sm leading-snug font-semibold short:text-xs">{t(`tutorial.${tip}.${!touchScreen() ? 'keys' : tip === 'move' && moveMode === 'tap' ? 'touchTap' : tip === 'move' && stickMoved ? 'touchMoved' : 'touch'}`)}</p>
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={skipTips} className="text-xs font-bold text-wood-dark underline">
              {t('tutorial.skip')}
            </button>
            <button type="button" onClick={() => seeTip(tip)} className="rounded-xl border-2 border-wood-dark bg-gold px-3 py-0.5 font-display text-sm font-semibold short:text-xs">
              {t('tutorial.gotIt')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
