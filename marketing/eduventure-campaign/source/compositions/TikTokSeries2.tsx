import type { ReactNode } from 'react'
import { AbsoluteFill, Sequence } from 'remotion'
import { Caption } from '../components/Caption'
import { EndCard, Music, Sfx, VoiceCtx, VoiceLines, type CampaignProps, type VoiceLine } from '../components/EndCard'
import { LogoReveal, Subtitles, TopShade } from '../components/TikTok'
import { BeforeAfter, MagicLibrary, MonitorFrame } from '../components/TikTok2'
import { CARD, Chip, Clip, CoinBurst, Flash, PhoneFrame, Sparkles, Tag } from '../components/Visuals'
import { C } from '../styles/theme'
import { TT, TT2 } from '../tiktok/copy'
import VO from '../voiceover/tt2.json'

// TikTok videos 5–10 (Dec 2026, storyboards/tiktok-series-2.md): six Malay videos with music, on-screen text and a
// Malay voice-over (source/voiceover/tt2.json) that doubles as the subtitles. Every gameplay shot is a real recording (assets/recordings/tt-*, and the 21 Nov 2026 game-*/lab-*
// clips for the "before" in video 10); the only drawn-in pictures are the logo, labels, sparkles and video 8's
// floating books.

const HEAD_Y = 400
const TAG_ROOM = 55
const CHIP_Y = 1265 // labels sit low, just above the subtitles (which sit above TikTok's caption area)
export type ClipProps = { src: string; from?: number; rate?: number; zoom?: [number, number]; focus?: [number, number]; whip?: boolean; lift?: number; card?: { scale: number; y: number } }

export function Cuts({ at, cuts }: { at: number; cuts: [number, ClipProps][] }) {
  let f = at
  return (
    <>
      {cuts.map(([len, c], i) => {
        const s = f
        f += len
        return (
          <Sequence key={`${c.src}-${i}`} from={s} durationInFrames={len}>
            <Clip {...c} />
          </Sequence>
        )
      })}
    </>
  )
}

/** A headline; `room` leaves space for tags drawn separately (Tags) above it. */
export function Head({ from, len, text, tag, room = false, size = 92, delay = 2 }: { from: number; len: number; text: string; tag?: string; room?: boolean; size?: number; delay?: number }) {
  return (
    <Sequence from={from} durationInFrames={len}>
      <TopShade />
      {tag ? <Tag text={tag} at="top" /> : null}
      <Caption text={text} y={tag || room ? HEAD_Y + TAG_ROOM : HEAD_Y} size={size} plate delay={delay} stagger={4} />
    </Sequence>
  )
}

/** Small labels, one per stretch: [from, frames, text]. */
export function Labels({ items, y = CHIP_Y }: { items: [number, number, string][]; y?: number }) {
  return (
    <>
      {items.map(([from, len, text]) => (
        <Sequence key={`${from}-${text}`} from={from} durationInFrames={len}>
          <Chip text={text} x={540} y={y} scale={0.8} />
        </Sequence>
      ))}
    </>
  )
}

/** The voice lines, their subtitles (hidden from `subsUntil`, the end card) and the music, which dips under the voice. */
export function Frame({ vo, music, from = 0, total, subsUntil, children }: { vo: VoiceLine[]; music: string; from?: number; total: number; subsUntil: number; children: ReactNode }) {
  return (
    <VoiceCtx.Provider value={vo}>
      <AbsoluteFill style={{ backgroundColor: C.ink }}>
        {children}
        <Sequence durationInFrames={subsUntil}>
          <Subtitles />
        </Sequence>
        <Music src={music} from={from} total={total} volume={0.6} lines={vo} />
        <VoiceLines lines={vo} />
      </AbsoluteFill>
    </VoiceCtx.Provider>
  )
}

export function End({ at, props, lines }: { at: number; props: CampaignProps; lines: [string, string] }) {
  return (
    <Sequence from={at}>
      <Flash />
      <EndCard props={props} lines={lines} badge={TT.badge} />
    </Sequence>
  )
}

/** VIDEO 5 — "Dunia yang hidup", 29 s. Music: Fairy Adventure (from 0:40). */
export const T5_FRAMES = 870
export function T5World(props: CampaignProps) {
  const t = TT2.t5
  return (
    <Frame vo={VO.T5 as VoiceLine[]} music="fairy-adventure.ogg" from={40} total={T5_FRAMES} subsUntil={750}>
      <Cuts at={0} cuts={[[120, { src: 'tt-v5-aerial', from: 0.3, whip: false, zoom: [1, 1.05] }]]} />
      <Head from={0} len={120} text={t.hook} size={100} delay={10} />
      <Cuts at={120} cuts={[[180, { src: 'tt-v5-rain', from: 5, rate: 1.15 }]]} />
      <Head from={120} len={180} text={t.discover} tag={t.tagWeather} size={88} />
      <Cuts
        at={300}
        cuts={[
          [45, { src: 'tt-v5-mist', from: 1.5 }],
          [45, { src: 'tt-v5-snow', from: 2 }],
          [45, { src: 'tt-v5-sparks', from: 1.5 }],
          [45, { src: 'tt-v5-petals', from: 2 }],
        ]}
      />
      <Sequence from={300} durationInFrames={180}>
        <Tag text={t.tagWeather} at="top" />
      </Sequence>
      <Labels items={t.weathers.map((w, i) => [300 + i * 45, 45, w] as [number, number, string])} />
      <Cuts
        at={480}
        cuts={[
          [36, { src: 'tt-v5-cny', from: 0.3 }],
          [36, { src: 'tt-v5-raya', from: 0.3 }],
          [36, { src: 'tt-v5-deepavali', from: 0.3 }],
          [36, { src: 'tt-v5-merdeka', from: 0.3 }],
        ]}
      />
      <Sequence from={480} durationInFrames={144}>
        <Tag text={t.tagFestival} at="top" />
      </Sequence>
      <Labels items={t.festivals.map((f, i) => [480 + i * 36, 36, f] as [number, number, string])} />
      <Cuts at={624} cuts={[[48, { src: 'tt-meet', from: 6 }]]} />
      <Sequence from={624} durationInFrames={48}>
        <Tag text={TT.tagTwo} at="top" />
      </Sequence>
      <Sequence from={672} durationInFrames={78}>
        <LogoReveal y={820} />
      </Sequence>
      <Head from={672} len={78} text={t.welcome} size={96} />
      <End at={750} props={props} lines={t.end} />
      <Sfx at={4} src="whoosh" volume={0.5} />
      <Sfx at={120} src="whoosh" volume={0.5} />
      {[300, 345, 390, 435, 480, 516, 552, 588, 624].map((f) => (
        <Sfx key={f} at={f} src="tap" volume={0.4} />
      ))}
      <Sfx at={672} src="gong" volume={0.5} />
      <Sfx at={750} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 6 — "Bina dunia kecil anda", 32 s. Music: Apple Cider (from 0:20). */
export const T6_FRAMES = 960
export function T6Island(props: CampaignProps) {
  const t = TT2.t6
  const TOP = 300 // step labels sit over the HUD (where the top tag would go), clear of the bench window and the build panel
  return (
    <Frame vo={VO.T6 as VoiceLine[]} music="apple-cider.mp3" from={20} total={T6_FRAMES} subsUntil={840}>
      <Cuts at={0} cuts={[[90, { src: 'tt-v6-tour', from: 3.5, whip: false }]]} />
      <Head from={0} len={90} text={t.hook} size={98} delay={8} />
      <Cuts
        at={90}
        cuts={[
          [75, { src: 'tt-v6-harvest', from: 0.6 }],
          [75, { src: 'tt-v6-craft', from: 0.6 }],
          [45, { src: 'tt-v6-sail', from: 1 }],
          [90, { src: 'tt-v6-house', from: 2, rate: 1.3 }],
          [135, { src: 'tt-v6-garden', from: 0.5, rate: 3.6 }],
          [135, { src: 'tt-v6-lumber', from: 1, rate: 1.4 }],
        ]}
      />
      <Labels y={TOP} items={[[90, 75, t.steps[0]], [165, 75, t.steps[1]], [240, 45, t.steps[2]], [285, 90, t.steps[3]], [375, 135, t.steps[4]]]} />
      <Head from={510} len={135} text={t.build} size={96} />
      <Labels items={[[510, 70, t.steps[5]], [580, 65, t.steps[6]]]} />
      <Cuts at={645} cuts={[[90, { src: 'tt-lab-showcase', from: 2.5 }]]} />
      <Head from={645} len={90} text={t.items} tag={TT.tagWorld} size={96} />
      <Cuts at={735} cuts={[[105, { src: 'tt-v6-tour', from: 0 }]]} />
      <Head from={735} len={105} text={t.create} size={96} />
      <End at={840} props={props} lines={t.end} />
      <Sfx at={4} src="whoosh" volume={0.5} />
      <Sfx at={105} src="slash" />
      <Sfx at={180} src="correct" />
      <Sfx at={240} src="whoosh" volume={0.5} />
      <Sfx at={300} src="plop" />
      <Sfx at={390} src="plop" />
      <Sfx at={440} src="plop" />
      <Sfx at={530} src="coins" />
      <Sfx at={590} src="levelup" volume={0.8} />
      <Sfx at={645} src="sparkle" />
      <Sfx at={840} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 7 — "Pengembaraan anda, di mana-mana", 26 s. Music: Plains Stage (from 0:30). */
export const T7_FRAMES = 780
export function T7Anywhere(props: CampaignProps) {
  const t = TT2.t7
  return (
    <Frame vo={VO.T7 as VoiceLine[]} music="plains-stage.ogg" from={30} total={T7_FRAMES} subsUntil={660}>
      <Cuts at={0} cuts={[[90, { src: 'tt-lab-dropin', from: 1, whip: false }]]} />
      <Head from={0} len={90} text={t.hook} size={110} delay={8} />
      <Sequence from={90} durationInFrames={90}>
        <MonitorFrame src="tt-v7-desktop-walk" from={0.5} />
      </Sequence>
      <Sequence from={180} durationInFrames={90}>
        <MonitorFrame src="tt-v7-desktop-battle" from={2.5} rate={1.3} />
      </Sequence>
      <Head from={90} len={180} text={t.ways} size={96} />
      <Labels items={[[90, 180, t.desktop]]} />
      <Sequence from={270} durationInFrames={165}>
        <PhoneFrame src="tt-v7-joystick" from={0.4} />
      </Sequence>
      <Labels items={[[270, 165, t.stick]]} />
      <Sequence from={435} durationInFrames={165}>
        <PhoneFrame src="tt-v7-tap" from={0.4} />
      </Sequence>
      <Labels items={[[435, 165, t.tap]]} />
      <Sequence from={270} durationInFrames={330}>
        <Tag text={TT.tagPhone} at="top" />
      </Sequence>
      <Sequence from={600} durationInFrames={60}>
        <PhoneFrame src="tt-phone-battle" from={2.2} rate={1.2} />
      </Sequence>
      <Head from={600} len={60} text={t.anywhere} size={84} />
      <End at={660} props={props} lines={t.end} />
      <Sfx at={4} src="whoosh" volume={0.5} />
      <Sfx at={90} src="pop" />
      <Sfx at={270} src="pop" />
      <Sfx at={435} src="pop" />
      <Sfx at={600} src="sparkle" />
      <Sfx at={660} src="finale" volume={0.9} />
    </Frame>
  )
}

/** Top tags, one per stretch: [from, frames, text] (subject names, as video 2 does). */
export function Tags({ items }: { items: [number, number, string][] }) {
  return (
    <>
      {items.map(([from, len, text]) => (
        <Sequence key={`${from}-${text}`} from={from} durationInFrames={len}>
          <Tag text={text} at="top" />
        </Sequence>
      ))}
    </>
  )
}

/** VIDEO 8 — "Setiap subjek satu pengembaraan", 31 s. Music: Fairy Adventure (from 1:20). */
export const T8_FRAMES = 930
export function T8Subjects(props: CampaignProps) {
  const t = TT2.t8
  const S = TT2.subjectLabels
  const LESSON = -700 // lessons fill the top third of the screen: lowered under the headline
  return (
    <Frame vo={VO.T8 as VoiceLine[]} music="fairy-adventure.ogg" from={80} total={T8_FRAMES} subsUntil={810}>
      <Sequence durationInFrames={120}>
        <MagicLibrary src="tt-library" from={1} />
      </Sequence>
      <Sequence durationInFrames={120}>
        <Caption text={t.hook} y={760} size={100} plate delay={8} stagger={4} />
      </Sequence>
      <Cuts at={120} cuts={[[75, { src: 'tt-v8-pick', from: 0.6, rate: 1.2, card: CARD }]]} />
      <Sequence from={120} durationInFrames={75}>
        <Caption text={t.pick} y={250} size={80} plate />
      </Sequence>
      <Cuts
        at={195}
        cuts={[
          [75, { src: 'tt-v8-battle-2', from: 1.2, rate: 1.3 }],
          [60, { src: 'tt-v8-battle-2', from: 6.3, rate: 1.2 }],
          [60, { src: 'tt-battle-maths', from: 1 }],
          [60, { src: 'tt-battle-science', from: 2, lift: -140 }], // its card grows after the answer: kept below the headline
          [60, { src: 'tt-battle-language', from: 1 }],
        ]}
      />
      <Head from={195} len={315} text={t.explore} room size={96} />
      <Tags items={[[195, 75, S.malay], [270, 60, S.gk], [330, 60, S.maths], [390, 60, S.science], [450, 60, S.english]]} />
      <Cuts
        at={510}
        cuts={[
          [60, { src: 'tt-v8-japanese', from: 1.5, lift: LESSON }],
          [60, { src: 'tt-v8-mandarin', from: 0.5, lift: LESSON }],
          [60, { src: 'tt-v8-arabic', from: 0.5, lift: LESSON }],
          [60, { src: 'tt-v8-python', from: 4, lift: LESSON }],
        ]}
      />
      <Head from={510} len={240} text={t.turn} room size={92} />
      <Tags items={[[510, 60, t.lessons.japanese], [570, 60, t.lessons.mandarin], [630, 60, t.lessons.arabic], [690, 60, t.lessons.python]]} />
      <Cuts at={750} cuts={[[60, { src: 'tt-boss', from: 9, rate: 1.4 }]]} />
      <Sequence from={750} durationInFrames={60}>
        <LogoReveal y={1180} width={760} />
      </Sequence>
      <End at={810} props={props} lines={t.end} />
      <Sfx at={4} src="sparkle" />
      <Sfx at={130} src="tap" />
      <Sfx at={160} src="tap" />
      {[195, 270, 330, 390, 450].map((f) => (
        <Sfx key={f} at={f} src="whoosh" volume={0.45} />
      ))}
      {[510, 570, 630, 690].map((f) => (
        <Sfx key={f} at={f} src="pop" volume={0.6} />
      ))}
      <Sfx at={750} src="gong" volume={0.5} />
      <Sfx at={810} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 9 — "Dari pemula ke legenda", 29 s. Music: Town Theme (from 0:15). One player, one recording run. */
export const T9_FRAMES = 870
export function T9Progress(props: CampaignProps) {
  const t = TT2.t9
  return (
    <Frame vo={VO.T9 as VoiceLine[]} music="town-theme.mp3" from={15} total={T9_FRAMES} subsUntil={750}>
      <Cuts at={0} cuts={[[90, { src: 'tt-creator', from: 1.5, rate: 1.3, whip: false }]]} />
      <Head from={0} len={90} text={t.hook} size={92} delay={8} />
      <Cuts
        at={90}
        cuts={[
          [90, { src: 'tt-v9-quest', from: 1.2, lift: 630 }], // Tok Rowan's dialog kept above the subtitles
          [60, { src: 'tt-v9-battle-1', from: 2, lift: -250 }], // the battle card grows upward: its question kept below the headline
          [45, { src: 'tt-v9-battle-1', from: 15.3, lift: -300 }], // the win cutscene, its "Menang!" below the headline
          [75, { src: 'tt-v9-report', from: 6, lift: 100 }], // "Misi selesai!": +30 XP, +20 gold, the Leaf Crown, "Naik tahap!"
          [75, { src: 'tt-v9-reward', from: 0, lift: 100 }],
          [90, { src: 'tt-v9-wear', from: 1.8, lift: -200 }],
          [90, { src: 'tt-v9-journal', from: 0.5, lift: -350 }],
        ]}
      />
      <Head from={180} len={105} text={t.stronger} tag={TT.tagReal} size={88} />
      <Sequence from={285} durationInFrames={330}>
        <Tag text={TT.tagReal} at="top" />
      </Sequence>
      {/* The quest and the reward have no label: the voice says them. */}
      <Labels items={[[240, 45, t.steps[0]], [360, 75, t.steps[1]], [525, 90, t.steps[2]]]} />
      <Sequence from={360} durationInFrames={75}>
        <Sparkles count={40} seed="lvl9" color="#fff3a0" />
      </Sequence>
      <Sequence from={285} durationInFrames={75}>
        <CoinBurst x={540} y={1100} delay={14} />
      </Sequence>
      <Cuts at={615} cuts={[[135, { src: 'tt-v9-hero', from: 0.3 }]]} />
      <Head from={615} len={135} text={t.story} size={88} />
      <End at={750} props={props} lines={t.end} />
      <Sfx at={4} src="sparkle" />
      <Sfx at={90} src="bell" volume={0.5} />
      <Sfx at={180} src="slash" />
      <Sfx at={240} src="correct" />
      <Sfx at={290} src="coins" />
      <Sfx at={362} src="levelup" volume={0.9} />
      <Sfx at={440} src="tap" />
      <Sfx at={530} src="correct" />
      <Sfx at={615} src="gong" volume={0.5} />
      <Sfx at={750} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 10 — "Di sebalik dunia EDUVENTURE", 34 s. Music: Town Theme (from 1:00). */
export const T10_FRAMES = 1020
export function T10Behind(props: CampaignProps) {
  const t = TT2.t10
  return (
    <Frame vo={VO.T10 as VoiceLine[]} music="town-theme.mp3" from={60} total={T10_FRAMES} subsUntil={900}>
      <Cuts at={0} cuts={[[120, { src: 'lab-kampung', from: 0.5, whip: false, zoom: [1, 1.06] }]]} />
      <Head from={0} len={120} text={t.idea} size={92} delay={8} />
      <Labels items={[[20, 100, t.started]]} />
      <Cuts
        at={120}
        cuts={[
          [50, { src: 'game-walk', from: 1 }],
          [50, { src: 'game-battle-1', from: 3 }],
          [50, { src: 'lab-science', from: 2 }],
        ]}
      />
      <Head from={120} len={150} text={t.vision} size={110} />
      <Labels items={[[120, 150, t.before]]} />
      <Sequence from={270} durationInFrames={150}>
        <BeforeAfter before={{ src: 'game-battle-1', from: 6 }} after={{ src: 'tt-battle-1', from: 6 }} labels={[t.before, t.after]} sweep={[20, 110]} />
      </Sequence>
      <Sequence from={420} durationInFrames={150}>
        <BeforeAfter before={{ src: 'lab-kampung', from: 2 }} after={{ src: 'tt-v5-rain', from: 9 }} labels={[t.before, t.after]} sweep={[20, 110]} />
      </Sequence>
      <Head from={270} len={300} text={t.improved} size={92} />
      <Cuts
        at={570}
        cuts={[
          [40, { src: 'tt-v6-lumber', from: 3 }],
          [40, { src: 'tt-v5-raya', from: 0.3 }],
          [40, { src: 'tt-v9-journal', from: 2, lift: -400 }],
          [40, { src: 'tt-meet', from: 6 }],
        ]}
      />
      <Head from={570} len={160} text={t.join} size={92} />
      <Labels items={[[570, 160, t.after]]} />
      <Cuts at={730} cuts={[[170, { src: 'tt-v10-feedback', from: 0.5, lift: -200 }]]} />
      <Head from={730} len={170} text={t.try} size={88} />
      <End at={900} props={props} lines={t.end} />
      <Sfx at={4} src="sparkle" />
      <Sfx at={120} src="whoosh" volume={0.5} />
      <Sfx at={290} src="whoosh" volume={0.5} />
      <Sfx at={440} src="whoosh" volume={0.5} />
      <Sfx at={570} src="pop" />
      <Sfx at={730} src="bell" volume={0.5} />
      <Sfx at={900} src="finale" volume={0.9} />
    </Frame>
  )
}
