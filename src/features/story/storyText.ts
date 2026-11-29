import type { TFunction } from 'i18next'
import { goal, type StoryState } from './storyRules'

/** The goal line with real names: "Talk to Elder Rowan", "Wood for Nori: 1/3". */
export function goalText(t: TFunction, s: StoryState): string {
  const g = goal(s)
  if (!g) return ''
  const p = g.params
  const name = p.npc ? t(`npc.${p.npc}.name`) : p.boss ? t(p.boss === 'guardian' ? 'boss.name' : `bosses.${p.boss}.name`) : undefined
  return t(g.key, {
    ...p,
    name,
    material: p.material ? t(`harvest.material.${p.material}`) : undefined,
    place: p.place ? t(`regions.${p.place}.name`) : undefined,
  })
}
