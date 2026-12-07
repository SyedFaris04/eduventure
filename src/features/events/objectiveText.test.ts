import { beforeAll, describe, expect, it } from 'vitest'
import i18n from 'i18next'
import { initI18n } from '../../i18n'
import { objectiveText } from './objectiveText'
import type { EventGoal } from './eventsApi'

const goal = (over: Partial<EventGoal>): EventGoal => ({ idx: 1, kind: 'answer_correct', subject: null, topic: null, island: null, target: 5, progress: 0, ...over })

describe('objectiveText', () => {
  beforeAll(async () => {
    await initI18n()
    await i18n.changeLanguage('en')
  })

  it('words each kind of goal, with the subject, topic and island filled in', () => {
    const t = i18n.t.bind(i18n)
    expect(objectiveText(t, goal({ kind: 'answer_correct', target: 20 }))).toBe('Answer 20 questions correctly')
    expect(objectiveText(t, goal({ kind: 'answer_subject', subject: 'mathematics' }))).toBe('Answer 5 Mathematics questions correctly')
    expect(objectiveText(t, goal({ kind: 'answer_topic', subject: 'mathematics', topic: 'Fractions', target: 20 }))).toBe('Answer 20 Fractions questions correctly')
    expect(objectiveText(t, goal({ kind: 'defeat_monsters', target: 3 }))).toBe('Win 3 battles')
    expect(objectiveText(t, goal({ kind: 'defeat_island', island: 'science_island', target: 2 }))).toBe(`Win 2 battles on ${i18n.t('regions.science_island.name')}`)
    expect(objectiveText(t, goal({ kind: 'harvest', target: 10 }))).toBe('Harvest 10 times')
    expect(objectiveText(t, goal({ kind: 'lesson', target: 2 }))).toBe('Finish 2 lessons')
    expect(objectiveText(t, goal({ kind: 'story_quest', target: 1 }))).toBe('Finish 1 story quests')
  })
})
