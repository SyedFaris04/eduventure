// Writes a migration that makes the database's expeditions match content/expeditions/*.json (decision #94), and adds
// each expedition's draft event. Run after editing a file, then push. Each run writes a new migration, one second
// after the latest, so a live migration is never edited. A clue whose place, spot, landmark, wording, objective,
// source, licence or solution changed goes back to review; an unchanged one keeps its status. The event is only
// created once: the owner sets its dates and publishes it in /admin.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const ISLANDS = ['greenhaven', 'science_island', 'mathematics_mountains', 'technology_city', 'language_kingdom']
const BANDS = ['under13', 'teen', 'adult']
const TEXTS = ['en', 'ms', 'hint_en', 'hint_ms']

const fail = (msg) => { throw new Error(msg) }
const text = (v, max, what) => (typeof v === 'string' && v.trim() && v.length <= max) || fail(`${what}: needs text of at most ${max} characters`)
const time = (v, what) => {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v ?? '')) fail(`${what}: use YYYY-MM-DDTHH:MM (Malaysia time)`)
  return `${v}:00+08:00`
}

const dir = 'content/expeditions'
const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
const q = (s) => `'${String(s).replace(/'/g, "''")}'`
const parts = []
for (const f of files) {
  const x = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'))
  if (!/^[a-z0-9_]{1,40}$/.test(x.id ?? '')) fail(`${f}: bad id`)
  for (const l of ['en', 'ms']) {
    text(x.name?.[l], 80, `${x.id} name.${l}`)
    text(x.description?.[l], 240, `${x.id} description.${l}`)
  }
  if (!/^[a-z0-9_]{1,40}$/.test(x.event?.id ?? '')) fail(`${x.id}: bad event id`)
  const starts = time(x.event.starts, `${x.id} event.starts`)
  const ends = time(x.event.ends, `${x.id} event.ends`)
  if (!(new Date(ends) > new Date(starts))) fail(`${x.id}: the event must end after it starts`)
  if (!Array.isArray(x.clues) || x.clues.length !== 5) fail(`${x.id}: needs exactly 5 clues`)
  x.clues.forEach((c, i) => {
    const w = `${x.id} clue ${i + 1}`
    if (c.idx !== i + 1) fail(`${w}: idx must be ${i + 1}`)
    if (!ISLANDS.includes(c.place)) fail(`${w}: unknown island ${c.place}`)
    if (!Number.isInteger(c.spot?.x) || !Number.isInteger(c.spot?.y) || c.spot.x < 0 || c.spot.y < 0) fail(`${w}: bad spot`)
    if (!['prop', 'npc'].includes(c.landmark?.kind)) fail(`${w}: landmark kind must be prop or npc`)
    text(c.landmark.id, 40, `${w} landmark id`)
    if (!/^[a-z_]{1,40}$/.test(c.subject ?? '')) fail(`${w}: bad subject`)
    text(c.objective, 400, `${w} objective`)
    text(c.source, 400, `${w} source`)
    text(c.licence, 80, `${w} licence`)
    text(c.solution, 800, `${w} solution`)
    for (const b of BANDS) for (const k of TEXTS) text(c.versions?.[b]?.[k], 300, `${w} ${b}.${k}`)
    if (Object.keys(c.versions).some((b) => !BANDS.includes(b))) fail(`${w}: versions are only ${BANDS.join(', ')}`)
  })

  const versions = (c) => JSON.stringify(Object.fromEntries(BANDS.map((b) => [b, Object.fromEntries(TEXTS.map((k) => [k, c.versions[b][k]]))])))
  const rows = x.clues.map((c) =>
    `  (${q(x.id)}, ${c.idx}, ${q(c.place)}, ${c.spot.x}, ${c.spot.y}, ${q(c.landmark.kind)}, ${q(c.landmark.id)}, ${q(c.subject)}, ` +
    `${q(c.objective)}, ${q(c.source)}, ${q(c.licence)}, ${q(c.solution)}, ${q(versions(c))}::jsonb)`)
  // The fields whose change sends a clue back to review.
  const same = `(c.place, c.x, c.y, c.landmark_kind, c.landmark, c.versions, c.objective, c.source, c.licence, c.solution)
    is not distinct from (excluded.place, excluded.x, excluded.y, excluded.landmark_kind, excluded.landmark, excluded.versions,
                          excluded.objective, excluded.source, excluded.licence, excluded.solution)`
  parts.push(`-- ${f}
insert into public.expeditions (id, name_en, name_ms, description_en, description_ms) values
  (${q(x.id)}, ${q(x.name.en)}, ${q(x.name.ms)}, ${q(x.description.en)}, ${q(x.description.ms)})
on conflict (id) do update set name_en = excluded.name_en, name_ms = excluded.name_ms,
  description_en = excluded.description_en, description_ms = excluded.description_ms;

insert into public.expedition_clues as c (expedition, idx, place, x, y, landmark_kind, landmark, subject_id, objective, source, licence, solution, versions) values
${rows.join(',\n')}
on conflict (expedition, idx) do update set
  status = case when ${same} then c.status else 'review' end,
  reviewed_by = case when ${same} then c.reviewed_by end,
  reviewed_at = case when ${same} then c.reviewed_at end,
  place = excluded.place, x = excluded.x, y = excluded.y, landmark_kind = excluded.landmark_kind, landmark = excluded.landmark,
  subject_id = excluded.subject_id, objective = excluded.objective, source = excluded.source, licence = excluded.licence,
  solution = excluded.solution, versions = excluded.versions;

insert into public.events (id, kind, expedition, name_en, name_ms, description_en, description_ms, starts_at, ends_at, age_bands, min_level) values
  (${q(x.event.id)}, 'expedition', ${q(x.id)}, ${q(x.name.en)}, ${q(x.name.ms)}, ${q(x.description.en)}, ${q(x.description.ms)},
   ${q(starts)}, ${q(ends)}, '{under13,teen,adult}', 1)
on conflict (id) do nothing;
`)
}

const sql = `-- Generated by scripts/gen-expedition.mjs from content/expeditions/*.json. Do not edit; edit the JSON and run it again.\n\n${parts.join('\n')}`
const mig = 'supabase/migrations'
const latest = readdirSync(mig).filter((f) => /^\d{14}_/.test(f)).sort().at(-1).slice(0, 14)
const t = new Date(Date.UTC(+latest.slice(0, 4), +latest.slice(4, 6) - 1, +latest.slice(6, 8), +latest.slice(8, 10), +latest.slice(10, 12), +latest.slice(12, 14) + 1))
const stamp = t.toISOString().replace(/[-:T]/g, '').slice(0, 14)
writeFileSync(`${mig}/${stamp}_expedition_content.sql`, sql)
console.log(`${files.length} expedition(s) -> ${stamp}_expedition_content.sql`)
