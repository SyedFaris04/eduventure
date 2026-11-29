import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Coins, Mountain, TreePine, X, type LucideIcon } from 'lucide-react'
import { Button, ProgressBar } from '../../components/ui'
import { useGame } from '../../game/store'
import { usePlace } from '../../game/placeStore'
import { MAX_BUILDING_LEVEL, storedNow, type BuildingId, type MyBuilding, type NextStep } from '../../game/buildings'
import { playSfx } from '../../audio/engine'
import { useSession } from '../authentication/useSession'
import { useProgression } from '../character/useCharacter'
import { materialsKey, useMaterials } from '../harvest/harvestApi'
import { BUILDING_ICON } from './buildingIcons'
import { buildingsKey, buyBuilding, collectBuilding, ProductionError, upgradeBuilding, useBuildings } from './productionApi'

/** A production building's panel on My island (decision #76): build, collect and upgrade; all decided by the server. */
export function ProductionPanel() {
  const id = useGame((s) => s.building)
  return id ? <Panel id={id} /> : null
}

const COST_ICON: Record<'gold' | 'wood' | 'stone', LucideIcon> = { gold: Coins, wood: TreePine, stone: Mountain }

function Costs({ next, have }: { next: NextStep; have: Record<'gold' | 'wood' | 'stone', number> }) {
  const { t } = useTranslation()
  return (
    <span className="flex flex-wrap gap-1.5">
      {(['gold', 'wood', 'stone'] as const).filter((k) => next[k] > 0).map((k) => {
        const Icon = COST_ICON[k]
        const short = have[k] < next[k]
        return (
          <span key={k} className={`flex items-center gap-1 rounded-full border-2 px-2 text-xs font-bold ${short ? 'border-danger/60 text-danger' : 'border-wood/40 text-wood-dark'}`}>
            <Icon size={12} aria-hidden /> {next[k]} <span className="sr-only">{t(`production.resource.${k}`)}</span>
          </span>
        )
      })}
    </span>
  )
}

function Panel({ id }: { id: BuildingId }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const uid = useSession().session?.user.id
  const visiting = usePlace((s) => s.visiting)
  const buildings = useBuildings(visiting ? undefined : uid).data
  const progression = useProgression(uid).data
  const materials = useMaterials(uid).data?.materials
  const [now, setNow] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const close = () => useGame.setState({ building: null })

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', key)
    return () => {
      clearInterval(tick)
      window.removeEventListener('keydown', key)
    }
  }, [])

  const b = buildings?.list.find((x) => x.id === id)
  const Icon = BUILDING_ICON[id]
  const what = (r: string) => t(`production.resource.${r}`)
  const have = { gold: progression?.gold ?? 0, wood: materials?.wood ?? 0, stone: materials?.stone ?? 0 }
  const affordable = (n: NextStep) => have.gold >= n.gold && have.wood >= n.wood && have.stone >= n.stone

  async function run<T>(work: () => Promise<T>, done: (r: T) => string, sound: Parameters<typeof playSfx>[0]) {
    setBusy(true)
    setMessage(null)
    try {
      const r = await work()
      setMessage({ ok: true, text: done(r) })
      playSfx(sound)
    } catch (e) {
      setMessage({ ok: false, text: t(e instanceof ProductionError ? e.message : 'production.errors.generic') })
    } finally {
      setBusy(false)
      for (const k of [buildingsKey(uid), materialsKey(uid)]) void queryClient.invalidateQueries({ queryKey: k })
    }
  }
  const setGold = (gold: number) =>
    queryClient.setQueryData(['progression', uid], (p: { xp: number; level: number; gold: number } | undefined) => (p ? { ...p, gold } : p))

  const build = (bb: MyBuilding) =>
    run(() => buyBuilding(id), (r) => (setGold(r.gold), t('production.builtNow', { what: what(bb.resource) })), 'buy')
  const upgrade = (bb: MyBuilding) =>
    run(
      () => upgradeBuilding(id),
      (r) => (setGold(r.gold), r.collected > 0 ? t('production.upgradedAndCollected', { level: r.level, n: r.collected, what: what(bb.resource) }) : t('production.upgraded', { level: r.level })),
      'levelup',
    )
  const collect = () =>
    run(() => collectBuilding(id), (r) => (setGold(r.gold), t('production.collected', { n: r.amount, what: what(r.resource) })), 'coin')

  let body: React.ReactNode = null
  if (visiting) {
    const level = visiting.buildings?.find((x) => x.id === id)?.level ?? 0
    body = <p className="text-sm font-semibold">{level > 0 ? t('production.visitBuilt', { level }) : t('production.visitEmpty')}</p>
  } else if (b && b.level === 0) {
    const level = progression?.level ?? 1
    body =
      level < b.unlock_level ? (
        <p className="font-display font-bold text-wood-dark">{t('production.opensAt', { level: b.unlock_level })}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={busy || !b.next || !affordable(b.next)} onClick={() => void build(b)}>
            <Coins size={16} aria-hidden /> {t('production.build', { gold: b.next?.gold ?? 0 })}
          </Button>
          <span className="text-sm font-semibold text-wood-dark">{b.next && t('production.rate', { n: b.next.per_hour, what: what(b.resource), cap: b.next.capacity })}</span>
        </div>
      )
  } else if (b && buildings) {
    const stored = storedNow(b, (now - buildings.at) / 1000)
    const full = stored >= b.capacity
    body = (
      <>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="font-display font-bold">{t('production.level', { level: b.level, max: MAX_BUILDING_LEVEL })}</p>
          <p className="text-sm font-semibold text-wood-dark">{t('production.rate', { n: b.per_hour, what: what(b.resource), cap: b.capacity })}</p>
        </div>
        <div className="flex items-center gap-2">
          <ProgressBar value={stored / b.capacity} label={t('production.stored', { n: stored, cap: b.capacity })} className="flex-1" thin />
          <Button disabled={busy || stored === 0} onClick={() => void collect()} className="shrink-0">
            {t('production.collect', { n: stored })}
          </Button>
        </div>
        {full && <p className="text-sm font-bold text-danger">{t('production.full')}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-wood/20 pt-2">
          {b.next ? (
            <>
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-semibold">{t('production.next', { level: b.next.level, n: b.next.per_hour, cap: b.next.capacity })}</p>
                <Costs next={b.next} have={have} />
              </div>
              <Button variant="secondary" disabled={busy || !affordable(b.next)} onClick={() => void upgrade(b)}>
                {t('production.upgrade')}
              </Button>
            </>
          ) : (
            <p className="font-display font-bold text-grass-dark">{t('production.top')}</p>
          )}
        </div>
      </>
    )
  }

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 grid place-items-center bg-ink/45 p-3 short:p-1">
      <section role="dialog" aria-modal="true" aria-label={t(`production.name.${id}`)} className="relative flex w-full max-w-md flex-col gap-2 rounded-3xl border-4 border-wood bg-cream p-4 shadow-[0_0_0_3px_var(--color-wood-dark),0_16px_40px_rgb(0_0_0/0.4)] short:max-w-lg short:p-3">
        <button type="button" onClick={close} aria-label={t('common.close')} className="absolute end-3 top-3 rounded-lg p-1 hover:bg-wood/10">
          <X aria-hidden />
        </button>
        <h2 className="flex items-center gap-2 pe-8 font-display text-2xl font-bold text-wood-dark short:text-xl">
          <Icon aria-hidden /> {t(`production.name.${id}`)}
        </h2>
        <p className="text-sm text-wood-dark/80">{t(`production.makes.${id}`)}</p>
        {message && (
          <p role={message.ok ? 'status' : 'alert'} className={`rounded-xl border-2 p-2 text-sm font-semibold ${message.ok ? 'border-grass-dark bg-grass/20' : 'border-danger bg-danger/10'}`}>
            {message.text}
          </p>
        )}
        {body}
      </section>
    </div>
  )
}
