import type { TFunction } from 'i18next'
import type { Mission } from './MissionsPanel'

/** A mission's name in words, with its target, subject and island filled in (the panel and the battle's note share it). */
export function missionTitle(t: TFunction, m: Pick<Mission, 'template_id' | 'festival' | 'target' | 'subject' | 'island'>): string {
  return m.festival
    ? t(`missions.festival.${m.template_id.split('_').at(-1)}`, { festival: t(`festival.name.${m.festival}`), target: m.target })
    : t(`missions.${m.template_id}`, {
        target: m.target,
        subject: m.subject ? t(`battle.subject.${m.subject}`, { defaultValue: m.subject }) : t('missions.anySubject'),
        island: m.island ? t(`regions.${m.island}.name`) : '',
      })
}
