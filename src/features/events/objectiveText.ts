import type { TFunction } from 'i18next'
import type { EventGoal } from './eventsApi'

/** An event goal in the player's language, worded from its kind and target (topics are stored in English). */
export function objectiveText(t: TFunction, g: EventGoal): string {
  return t(`events.goal.${g.kind}`, {
    target: g.target,
    subject: g.subject ? t(`battle.subject.${g.subject}`, { defaultValue: g.subject }) : '',
    topic: g.topic ?? '',
    island: g.island ? t(`regions.${g.island}.name`) : '',
  })
}
