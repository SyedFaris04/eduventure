import type { ReactNode } from 'react'
import { AbsoluteFill, Sequence } from 'remotion'
import { Caption } from '../components/Caption'
import { EndCard, Music, Sfx, VoiceCtx, VoiceLines, type CampaignProps, type VoiceLine } from '../components/EndCard'
import { LogoReveal, Steps, Subtitles, TopShade } from '../components/TikTok'
import { Clip, CoinBurst, Flash, PhoneFrame, Sparkles, Tag } from '../components/Visuals'
import { C } from '../styles/theme'
import { TT } from '../tiktok/copy'
import VO from '../voiceover/tt.json'

// The TikTok series (Dec 2026, storyboards/tiktok-series.md): four Malay videos of 25–30 s. Every gameplay and
// website shot is a real recording (assets/recordings/tt-*); the voice lines (source/voiceover/tt.json) double as the
// subtitles. Videos 1–3 build interest; video 4 shows how to start.

const HEAD_Y = 400
const TAG_ROOM = 55 // a three-line headline would otherwise cover the tag above it
type ClipProps = { src: string; from?: number; rate?: number; zoom?: [number, number]; focus?: [number, number]; whip?: boolean; lift?: number }

/** Clips played back to back from frame `at`: [frames, clip]. */
function Cuts({ at, cuts }: { at: number; cuts: [number, ClipProps][] }) {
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

/** A headline (and an honest tag) over a stretch of the video, on a dark top shade and a soft dark plate (the game's panels are cream). */
function Head({ from, len, text, tag, size = 92, plate = true, delay = 2 }: { from: number; len: number; text: string; tag?: string; size?: number; plate?: boolean; delay?: number }) {
  return (
    <Sequence from={from} durationInFrames={len}>
      <TopShade />
      {tag ? <Tag text={tag} at="top" /> : null}
      <Caption text={text} y={tag ? HEAD_Y + TAG_ROOM : HEAD_Y} size={size} plate={plate} delay={delay} stagger={4} />
    </Sequence>
  )
}

/** The voice lines, their subtitles (hidden from `subsUntil`, where the end card shows the same words) and music. */
function Frame({ vo, music, total, subsUntil, children }: { vo: VoiceLine[]; music: string; total: number; subsUntil: number; children: ReactNode }) {
  return (
    <VoiceCtx.Provider value={vo}>
      <AbsoluteFill style={{ backgroundColor: C.ink }}>
        {children}
        <Sequence durationInFrames={subsUntil}>
          <Subtitles />
        </Sequence>
        <Music src={music} total={total} volume={0.6} lines={vo} />
        <VoiceLines lines={vo} />
      </AbsoluteFill>
    </VoiceCtx.Provider>
  )
}

/** VIDEO 1 — "Pengembaraan bermula", the big reveal, 27 s. Music: Fairy Adventure. */
export const T1_FRAMES = 810
export function T1Reveal(props: CampaignProps) {
  const vo = VO.T1 as VoiceLine[]
  return (
    <Frame vo={vo} music="fairy-adventure.ogg" total={T1_FRAMES} subsUntil={705}>
      <Sequence durationInFrames={135}>
        <Clip src="tt-lab-dropin" from={0} rate={0.85} zoom={[1, 1.06]} whip={false} />
        <TopShade />
        <Caption plate text={TT.t1.hook} y={HEAD_Y + 30} size={94} delay={14} stagger={5} />
      </Sequence>
      <Sequence from={135} durationInFrames={60}>
        <LogoReveal y={820} />
      </Sequence>
      <Sequence from={195} durationInFrames={90}>
        <Flash />
        <Clip src="tt-lab-kampung" from={1} zoom={[1.02, 1.1]} whip={false} />
      </Sequence>
      <Head from={135} len={150} text={TT.t1.welcome} size={100} />
      <Cuts
        at={285}
        cuts={[
          [30, { src: 'tt-walk', from: 1.5 }],
          [30, { src: 'tt-boat', from: 2 }],
          [30, { src: 'tt-lab-science', from: 2 }],
          [30, { src: 'tt-walk-maths', from: 1 }],
          [30, { src: 'tt-npc', from: 1.6, lift: 380 }],
          [30, { src: 'tt-lab-tech', from: 2 }],
          [30, { src: 'tt-lab-language', from: 2 }],
          [30, { src: 'tt-creator', from: 2, rate: 1.5 }],
        ]}
      />
      <Head from={285} len={240} text={TT.t1.explore} tag={TT.tagReal} size={104} />
      <Cuts
        at={525}
        cuts={[
          [75, { src: 'tt-battle-science', from: 2 }],
          [60, { src: 'tt-levelup', from: 18.5, lift: 420 }],
          [45, { src: 'tt-pet', from: 1.8 }],
        ]}
      />
      <Head from={525} len={180} text={TT.t1.next} tag={TT.tagReal} size={88} />
      <Sequence from={705}>
        <Flash />
        <EndCard props={props} lines={TT.t1.end} badge={TT.badge} />
      </Sequence>
      <Sfx at={4} src="whoosh" volume={0.5} />
      <Sfx at={135} src="sparkle" />
      <Sfx at={140} src="gong" volume={0.5} />
      <Sfx at={195} src="whoosh" volume={0.5} />
      <Sfx at={285} src="whoosh" volume={0.5} />
      <Sfx at={525} src="slash" />
      <Sfx at={585} src="levelup" volume={0.8} />
      <Sfx at={705} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 2 — "Belajar jadi pengembaraan", 28.5 s. Music: Plains Stage. */
export const T2_FRAMES = 855
export function T2Learning(props: CampaignProps) {
  const vo = VO.T2 as VoiceLine[]
  return (
    <Frame vo={vo} music="plains-stage.ogg" total={T2_FRAMES} subsUntil={735}>
      <Cuts at={0} cuts={[[120, { src: 'tt-battle-1', from: 0, whip: false }]]} />
      <Head from={0} len={120} text={TT.t2.hook} size={96} plate />
      <Cuts
        at={120}
        cuts={[
          [90, { src: 'tt-battle-science', from: 12.2 }],
          [90, { src: 'tt-battle-maths', from: 1 }],
          [90, { src: 'tt-battle-language', from: 1 }],
        ]}
      />
      <Head from={120} len={270} text={TT.t2.answer} />
      {TT.subjects.map((s, i) => (
        <Sequence key={s} from={120 + i * 90} durationInFrames={90}>
          <Tag text={s} at="top" />
        </Sequence>
      ))}
      <Cuts
        at={390}
        cuts={[
          [90, { src: 'tt-battle-maths', from: 14.6, lift: -300 }],
          [120, { src: 'tt-levelup', from: 18.2, lift: 420 }],
        ]}
      />
      <Sequence from={390} durationInFrames={90}>
        <CoinBurst x={540} y={1100} delay={20} />
      </Sequence>
      <Sequence from={480} durationInFrames={120}>
        <Sparkles count={40} seed="lvl" color="#fff3a0" />
      </Sequence>
      <Head from={390} len={210} text={TT.t2.reward} size={84} />
      <Cuts
        at={600}
        cuts={[
          [45, { src: 'tt-code', from: 3.8, lift: -520 }],
          [45, { src: 'tt-english', from: 7.6, lift: -520 }],
          [45, { src: 'tt-library', from: 1 }],
        ]}
      />
      <Head from={600} len={135} text={TT.t2.every} size={84} />
      <Sequence from={735}>
        <Flash />
        <EndCard props={props} lines={TT.t2.end} badge={TT.badge} />
      </Sequence>
      <Sfx at={6} src="pop" />
      <Sfx at={120} src="whoosh" volume={0.5} />
      <Sfx at={210} src="whoosh" volume={0.5} />
      <Sfx at={300} src="whoosh" volume={0.5} />
      <Sfx at={410} src="coins" />
      <Sfx at={490} src="levelup" volume={0.9} />
      <Sfx at={600} src="tap" />
      <Sfx at={645} src="tap" />
      <Sfx at={690} src="tap" />
      <Sfx at={735} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 3 — "Main bersama kawan", 28 s. Music: Town Theme RPG. */
export const T3_FRAMES = 840
export function T3Friends(props: CampaignProps) {
  const vo = VO.T3 as VoiceLine[]
  return (
    <Frame vo={vo} music="town-theme.mp3" total={T3_FRAMES} subsUntil={720}>
      <Cuts at={0} cuts={[[210, { src: 'tt-meet', from: 2.5, whip: false }]]} />
      <Head from={0} len={150} text={TT.t3.hook} tag={TT.tagTwo} size={96} plate />
      <Cuts
        at={210}
        cuts={[
          [60, { src: 'tt-friend-add', from: 0.7, lift: -520 }],
          [60, { src: 'tt-friend-accept', from: 0.6, lift: -520 }],
          [90, { src: 'tt-chat', from: 3, rate: 2, lift: -200 }],
        ]}
      />
      <Head from={150} len={270} text={TT.t3.meet} tag={TT.tagTwo} size={104} />
      <Cuts
        at={420}
        cuts={[
          [60, { src: 'tt-party-invite', from: 3, rate: 1.5, lift: -520 }],
          [60, { src: 'tt-boss', from: 0.3, rate: 1.5 }],
          [90, { src: 'tt-boss', from: 9, rate: 1.6 }],
        ]}
      />
      <Head from={420} len={210} text={TT.t3.coop} tag={TT.tagTwo} size={96} />
      <Cuts at={630} cuts={[[90, { src: 'tt-boss', from: 65.3, lift: 300 }]]} />
      <Head from={630} len={90} text={TT.t3.waiting} size={96} />
      <Sequence from={720}>
        <Flash />
        <EndCard props={props} lines={TT.t3.end} badge={TT.badge} />
      </Sequence>
      <Sfx at={6} src="pop" />
      <Sfx at={210} src="whoosh" volume={0.5} />
      <Sfx at={290} src="correct" />
      <Sfx at={360} src="tap" />
      <Sfx at={420} src="bell" volume={0.5} />
      <Sfx at={480} src="whoosh" volume={0.5} />
      <Sfx at={630} src="gong" volume={0.6} />
      <Sfx at={720} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 4 — "Mulakan sekarang", the conversion video, 29 s. Music: Apple Cider. */
export const T4_FRAMES = 870
export function T4Start(props: CampaignProps) {
  const vo = VO.T4 as VoiceLine[]
  return (
    <Frame vo={vo} music="apple-cider.mp3" total={T4_FRAMES} subsUntil={690}>
      <Cuts
        at={0}
        cuts={[
          [30, { src: 'tt-lab-dropin', from: 3, whip: false }],
          [30, { src: 'tt-battle-science', from: 3 }],
          [30, { src: 'tt-pet', from: 2 }],
          [30, { src: 'tt-meet', from: 3 }],
        ]}
      />
      <Head from={0} len={120} text={TT.t4.hook} size={96} plate />
      <Cuts
        at={120}
        cuts={[
          [20, { src: 'tt-walk-science', from: 1 }],
          [20, { src: 'tt-battle-maths', from: 15.4, lift: -300 }],
          [20, { src: 'tt-lab-showcase', from: 3 }],
          [20, { src: 'tt-code', from: 1.5, lift: -520 }],
          [20, { src: 'tt-boss', from: 12 }],
          [20, { src: 'tt-levelup', from: 18.5, lift: 420 }],
        ]}
      />
      <Head from={120} len={120} text={TT.t4.features} size={104} />
      <Cuts
        at={240}
        cuts={[
          [30, { src: 'tt-site-hero', from: 1 }],
          [60, { src: 'tt-site-play', from: 0.8 }],
          [45, { src: 'tt-site-play', from: 3.6 }],
          [90, { src: 'tt-site-play', from: 6.2, rate: 1.1, lift: 250 }],
        ]}
      />
      <Head from={240} len={225} text={TT.t4.web} tag={TT.tagSite} size={100} />
      <Sequence from={262} durationInFrames={203}>
        <Steps items={TT.t4.steps} y={560} every={55} size={40} />
      </Sequence>
      <Cuts at={465} cuts={[[75, { src: 'tt-site-apk', from: 0.5 }]]} />
      <Head from={465} len={75} text={TT.t4.apk} tag={TT.tagSite} size={96} />
      <Sequence from={540} durationInFrames={150}>
        <PhoneFrame src="tt-phone-battle" from={0.5} y={980} />
        <Tag text={TT.tagPhone} at="top" />
        <Caption text={TT.t4.free} y={HEAD_Y + TAG_ROOM} size={84} plate />
      </Sequence>
      <Sequence from={690}>
        <Flash />
        <EndCard props={props} lines={TT.t4.end} badge={TT.badge} />
      </Sequence>
      <Sfx at={4} src="whoosh" volume={0.5} />
      <Sfx at={120} src="whoosh" volume={0.5} />
      <Sfx at={240} src="pop" />
      <Sfx at={317} src="tap" />
      <Sfx at={372} src="tap" />
      <Sfx at={465} src="whoosh" volume={0.5} />
      <Sfx at={540} src="coins" />
      <Sfx at={690} src="finale" volume={0.9} />
    </Frame>
  )
}
