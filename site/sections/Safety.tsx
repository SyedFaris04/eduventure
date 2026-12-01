import { Ban, MessageSquareHeart, ShieldCheck, Users } from 'lucide-react'
import type { SiteCopy } from '../App'
import { BrandIcon, Section } from '../ui'

const POINTS = [
  { key: 'parents', Icon: Users },
  { key: 'chat', Icon: MessageSquareHeart },
  { key: 'boards', Icon: ShieldCheck },
  { key: 'fair', Icon: Ban },
] as const

/** Safety for children: what parents control, how chat works by age, and the fair-play promise. */
export function Safety({ t }: { t: SiteCopy }) {
  return (
    <Section id="safety" title={t.safety.title} lead={t.safety.lead}>
      <div className="grid items-center gap-6 lg:grid-cols-[auto_1fr]">
        <BrandIcon name="shield" size={140} className="mx-auto hidden lg:block" />
        <ul className="grid gap-4 sm:grid-cols-2">
          {POINTS.map(({ key, Icon }) => (
            <li key={key} className="glass flex items-start gap-3 rounded-3xl p-5">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gem/15 text-gem">
                <Icon aria-hidden />
              </span>
              <p className="font-semibold text-star">{t.safety.points[key]}</p>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}
