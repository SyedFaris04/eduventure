import { Sequence } from 'remotion'
import { Caption } from '../components/Caption'
import { Sfx, type CampaignProps, type VoiceLine } from '../components/EndCard'
import { LogoReveal } from '../components/TikTok'
import { MonitorFrame } from '../components/TikTok2'
import { LightOpen, MorningTint, SideBySide, StudyDesk } from '../components/TikTok3'
import { CoinBurst, PhoneFrame, Sparkles } from '../components/Visuals'
import { TT3 } from '../tiktok/copy'
import VO from '../voiceover/tt3.json'
import { Cuts, End, Frame, Head, Labels } from './TikTokSeries2'

// TikTok videos 11–20 (Dec 2026, storyboards/tiktok-series-3.md): ten Malay videos with music, on-screen text and a
// Malay voice-over (source/voiceover/tt3.json) that doubles as the subtitles. Every gameplay shot is a real recording
// (assets/recordings/tt-*; the new ones from source/recording/tt-v11-together.capture.ts). The only drawn pictures are
// the logo, labels, sparkles, the opening light, a warm morning tint, device frames, two screens side by side, and
// video 17's study desk.

const vo = (k: keyof typeof VO) => VO[k] as unknown as VoiceLine[]

/** VIDEO 11 — "Pengembaraan bermula", 32 s. Music: Fairy Adventure (from the start, a slow build). */
export const T11_FRAMES = 960
export function T11Quest(props: CampaignProps) {
  const t = TT3.t11
  return (
    <Frame vo={vo('T11')} music="fairy-adventure.ogg" from={0} total={T11_FRAMES} subsUntil={840}>
      <Cuts at={0} cuts={[[150, { src: 'tt-v5-aerial', from: 0, whip: false, zoom: [1, 1.1] }]]} />
      <Sequence durationInFrames={150}>
        <MorningTint frames={150} />
        <Sparkles count={30} seed="t11" color="#fff3c0" />
        <LightOpen frames={70} />
      </Sequence>
      <Head from={24} len={126} text={t.hook} size={88} delay={24} />
      <Cuts at={150} cuts={[[90, { src: 'tt-walk', from: 0.4 }], [90, { src: 'tt-walk-language', from: 0.4 }]]} />
      <Head from={150} len={180} text={t.world} size={96} />
      <Cuts
        at={330}
        cuts={[
          [130, { src: 'tt-v9-quest', from: 1.2, lift: 630 }], // Tok Rowan's dialog kept above the subtitles
          [55, { src: 'tt-v9-battle-1', from: 2, lift: -250 }],
          [85, { src: 'tt-v9-report', from: 6, lift: 100 }],
        ]}
      />
      <Head from={330} len={270} text={t.quest} size={84} />
      <Labels items={[[330, 130, t.steps[0]], [515, 85, t.steps[1]]]} />
      <Cuts at={600} cuts={[[140, { src: 'tt-v9-hero', from: 0.2 }], [100, { src: 'tt-lab-kampung', from: 1, zoom: [1.05, 1.0] }]]} />
      <Head from={600} len={240} text={t.story} size={96} />
      <End at={840} props={props} lines={t.end} />
      <Sfx at={20} src="sparkle" volume={0.6} />
      <Sfx at={150} src="whoosh" volume={0.5} />
      <Sfx at={330} src="bell" volume={0.5} />
      <Sfx at={470} src="correct" />
      <Sfx at={540} src="coins" />
      <Sfx at={600} src="whoosh" volume={0.5} />
      <Sfx at={840} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 12 — "Lebih kuat bersama", 33 s. Music: Plains Stage (from the start). Four real players on four devices. */
export const T12_FRAMES = 990
export function T12Together(props: CampaignProps) {
  const t = TT3.t12
  return (
    <Frame vo={vo('T12')} music="plains-stage.ogg" from={0} total={T12_FRAMES} subsUntil={870}>
      <Cuts at={0} cuts={[[165, { src: 'tt-lab-science', from: 0.5, whip: false, zoom: [1, 1.08] }]]} />
      <Head from={0} len={165} text={t.hook} size={86} delay={8} />
      <Cuts
        at={165}
        cuts={[
          [60, { src: 'tt-friend-add', from: 1.6 }],
          [55, { src: 'tt-friend-accept', from: 1.4 }],
          [90, { src: 'tt-v12-arrive', from: 3.6 }],
        ]}
      />
      <Head from={165} len={205} text={t.shared} size={90} />
      <Labels items={[[165, 115, t.labels.add], [280, 90, t.labels.four]]} />
      <Cuts
        at={370}
        cuts={[
          [70, { src: 'tt-party-invite', from: 1.6 }],
          [110, { src: 'tt-boss', from: 9.5 }],
          [90, { src: 'tt-boss', from: 70.5 }],
        ]}
      />
      <Head from={370} len={270} text={t.together} size={74} />
      <Labels items={[[370, 70, t.labels.party]]} />
      {/* below "Penjaga tunduk!" and "Naik tahap!" (no subtitle then) */}
      <Labels items={[[550, 90, t.labels.boss]]} y={1610} />
      <Cuts at={640} cuts={[[230, { src: 'tt-v12-group', from: 8.9, whip: false }]]} />
      <Head from={640} len={230} text={t.team} size={88} />
      <End at={870} props={props} lines={t.end} />
      <Sfx at={4} src="whoosh" volume={0.5} />
      <Sfx at={170} src="tap" />
      <Sfx at={230} src="pop" />
      <Sfx at={290} src="whoosh" volume={0.5} />
      <Sfx at={385} src="bell" volume={0.5} />
      <Sfx at={450} src="slash" />
      <Sfx at={552} src="boom" volume={0.5} />
      <Sfx at={640} src="sparkle" />
      <Sfx at={870} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 13 — "Uji ilmu anda", 32 s. Music: Plains Stage (from 0:20). A real friend duel, filmed on both screens. */
export const T13_FRAMES = 960
export function T13Duel(props: CampaignProps) {
  const t = TT3.t13
  // In tt-v13-duel-a (Aina's screen): round 1's question at 2.6 s, round 2 at 10, round 3 at 16.7 (Hafiz misses, Aina
  // gets it at 23), round 4 at 26.7, "Anda menang!" at 30.1. Hafiz's screen (tt-v13-duel-b) runs about 2.2 s later.
  const DOWN = -560 // the duel fills the top of the page: lowered under the headline
  return (
    <Frame vo={vo('T13')} music="plains-stage.ogg" from={20} total={T13_FRAMES} subsUntil={840}>
      <Cuts at={0} cuts={[[160, { src: 'tt-v13-duel-a', from: 2.3, whip: false, zoom: [1, 1.06], focus: [0.5, 0.2], lift: DOWN }]]} />
      <Sequence durationInFrames={50}>
        <LightOpen frames={40} />
      </Sequence>
      <Head from={10} len={150} text={t.hook} size={104} delay={14} />
      <Sequence from={160} durationInFrames={100}>
        <SideBySide left={{ src: 'tt-v13-duel-a', from: 10.2 }} right={{ src: 'tt-v13-duel-b', from: 12.4 }} names={['AINA', 'HAFIZ']} />
      </Sequence>
      <Cuts at={260} cuts={[[60, { src: 'tt-v13-duel-b', from: 20.2, lift: DOWN }], [60, { src: 'tt-v13-duel-a', from: 21.8, lift: DOWN }]]} />
      <Head from={160} len={220} text={t.test} size={100} />
      <Labels items={[[160, 100, t.labels.duel]]} />
      <Cuts at={380} cuts={[[230, { src: 'tt-v13-duel-a', from: 26.2, whip: false, lift: DOWN }]]} />
      <Head from={380} len={230} text={t.counts} size={100} />
      <Labels items={[[497, 113, t.labels.first]]} />
      <Cuts at={610} cuts={[[230, { src: 'tt-v13-arena', from: 0.3, whip: false, zoom: [1, 1.1], focus: [0.5, 0.1], lift: DOWN }]]} />
      <Head from={610} len={230} text={t.improve} size={84} />
      <Labels items={[[610, 115, t.labels.arena], [725, 115, t.labels.board]]} />
      <End at={840} props={props} lines={t.end} />
      <Sfx at={0} src="boom" volume={0.6} />
      <Sfx at={160} src="whoosh" volume={0.5} />
      <Sfx at={260} src="tap" />
      <Sfx at={320} src="tap" />
      <Sfx at={380} src="whoosh" volume={0.5} />
      <Sfx at={610} src="gong" volume={0.5} />
      <Sfx at={840} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 14 — "Cipta identiti anda", 32 s. Music: Apple Cider (from 0:40). */
export const T14_FRAMES = 960
export function T14Identity(props: CampaignProps) {
  const t = TT3.t14
  const L = t.labels
  const HERO = { zoom: [1.5, 1.6] as [number, number], focus: [0.5, 0.13] as [number, number], lift: -480 } // the creator's preview, close up
  const CARD = { scale: 0.78, y: 190 } // the whole creator as a framed screen, under the caption
  return (
    <Frame vo={vo('T14')} music="apple-cider.mp3" from={40} total={T14_FRAMES} subsUntil={840}>
      <Cuts at={0} cuts={[[160, { src: 'tt-v14-edit', from: 0.2, whip: false, ...HERO }]]} />
      <Head from={0} len={160} text={t.hook} size={98} delay={8} />
      <Cuts
        at={160}
        cuts={[
          [80, { src: 'tt-creator', from: 0.2, card: CARD }],
          [80, { src: 'tt-v14-edit', from: 5.2, card: CARD }],
          [80, { src: 'tt-v14-edit', from: 7.4, card: CARD }],
        ]}
      />
      <Sequence from={160} durationInFrames={240}>
        <Caption text={t.express} y={250} size={84} plate />
      </Sequence>
      <Labels items={[[160, 80, L.body], [240, 80, L.hair], [320, 80, L.free]]} />
      <Cuts
        at={400}
        cuts={[
          [80, { src: 'tt-v14-edit', from: 10.8, card: CARD }],
          [80, { src: 'tt-v14-edit', from: 16.2, card: CARD }],
          [80, { src: 'tt-v9-wear', from: 1.2 }],
        ]}
      />
      <Sequence from={400} durationInFrames={240}>
        <Caption text={t.yours} y={250} size={80} plate />
      </Sequence>
      <Labels items={[[400, 80, L.outfit], [480, 80, L.gear], [560, 80, L.crown]]} />
      <Cuts at={640} cuts={[[200, { src: 'tt-v14-world', from: 0, rate: 0.95 }]]} />
      <Head from={640} len={200} text={t.journey} size={96} />
      <End at={840} props={props} lines={t.end} />
      <Sfx at={4} src="sparkle" />
      {[160, 240, 320, 400, 480].map((f) => (
        <Sfx key={f} at={f} src="pop" volume={0.6} />
      ))}
      <Sfx at={575} src="sparkle" />
      <Sfx at={640} src="whoosh" volume={0.5} />
      <Sfx at={840} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 15 — "Ilmu membawa ganjaran", 32 s. Music: Town Theme (from 0:30). */
export const T15_FRAMES = 960
export function T15Rewards(props: CampaignProps) {
  const t = TT3.t15
  const L = t.labels
  return (
    <Frame vo={vo('T15')} music="town-theme.mp3" from={30} total={T15_FRAMES} subsUntil={840}>
      {/* tt-levelup: a question at 1 s (right at 3), the last at 12 s, the win cutscene at 15, the results from 18 */}
      <Cuts at={0} cuts={[[165, { src: 'tt-levelup', from: 0.8, whip: false, zoom: [1, 1.06], focus: [0.5, 0.45] }]]} />
      <Head from={0} len={165} text={t.hook} size={90} delay={8} />
      {/* the win cutscene (15.3 s) has letterbox bars: zoomed past them */}
      <Cuts
        at={165}
        cuts={[
          [111, { src: 'tt-levelup', from: 11.6, whip: false }],
          [64, { src: 'tt-levelup', from: 15.3, whip: false, zoom: [1.3, 1.36], focus: [0.5, 0.5] }],
        ]}
      />
      <Head from={165} len={175} text={t.think} size={110} />
      <Cuts at={340} cuts={[[130, { src: 'tt-levelup', from: 18, zoom: [1.08, 1.16], focus: [0.5, 0.62], lift: 260 }], [90, { src: 'tt-v9-report', from: 6, lift: 100 }]]} />
      <Head from={340} len={220} text={t.progress} size={92} />
      <Labels items={[[340, 65, L.reward], [405, 155, L.unlock]]} />
      <Sequence from={350} durationInFrames={70}>
        <CoinBurst x={540} y={1100} delay={6} />
      </Sequence>
      <Sequence from={470} durationInFrames={90}>
        <Sparkles count={40} seed="t15" color="#fff3a0" />
      </Sequence>
      <Cuts
        at={560}
        cuts={[
          [95, { src: 'tt-pet', from: 2.2 }],
          [70, { src: 'tt-library', from: 0.6 }],
          [55, { src: 'tt-v9-wear', from: 1.5 }],
          [60, { src: 'tt-v9-hero', from: 0.4 }],
        ]}
      />
      <Head from={560} len={280} text={t.forward} size={84} />
      <Labels items={[[560, 95, L.pet], [655, 70, L.topics], [725, 55, L.wear]]} />
      <End at={840} props={props} lines={t.end} />
      <Sfx at={4} src="tap" />
      <Sfx at={200} src="tap" />
      <Sfx at={230} src="correct" />
      <Sfx at={345} src="coins" />
      <Sfx at={405} src="levelup" volume={0.8} />
      <Sfx at={560} src="sparkle" />
      <Sfx at={840} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 16 — "Di sebalik ufuk", 33 s. Music: Fairy Adventure (from 1:00). */
export const T16_FRAMES = 990
export function T16Horizon(props: CampaignProps) {
  const t = TT3.t16
  const P = t.places
  return (
    <Frame vo={vo('T16')} music="fairy-adventure.ogg" from={60} total={T16_FRAMES} subsUntil={870}>
      <Cuts at={0} cuts={[[190, { src: 'tt-lab-kampung', from: 0, whip: false, zoom: [1.1, 1] }]]} />
      <Head from={0} len={190} text={t.hook} size={104} delay={8} />
      <Cuts
        at={190}
        cuts={[
          [70, { src: 'tt-walk-maths', from: 0.5 }],
          [70, { src: 'tt-walk-science', from: 0.6 }],
          [70, { src: 'tt-walk-language', from: 1.2 }],
        ]}
      />
      <Head from={190} len={210} text={t.discover} size={92} />
      <Labels items={[[0, 190, P.kampung], [190, 70, P.maths], [260, 70, P.science], [330, 70, P.language]]} />
      <Cuts
        at={400}
        cuts={[
          [50, { src: 'tt-v5-mist', from: 2 }],
          [50, { src: 'tt-v5-snow', from: 3 }],
          [45, { src: 'tt-v5-sparks', from: 3 }],
          [45, { src: 'tt-v5-petals', from: 3 }],
          [50, { src: 'tt-v5-rain', from: 7 }],
        ]}
      />
      <Head from={400} len={240} text={t.possible} size={96} />
      <Cuts at={640} cuts={[[115, { src: 'tt-lab-tech', from: 0.5, whip: false }], [115, { src: 'tt-lab-dropin', from: 1 }]]} />
      <Head from={640} len={230} text={t.next} size={92} />
      <Labels items={[[640, 115, P.tech]]} />
      <End at={870} props={props} lines={t.end} />
      <Sfx at={4} src="whoosh" volume={0.5} />
      {[190, 260, 330].map((f) => (
        <Sfx key={f} at={f} src="whoosh" volume={0.4} />
      ))}
      {[400, 450, 500, 545, 590].map((f) => (
        <Sfx key={f} at={f} src="tap" volume={0.4} />
      ))}
      <Sfx at={640} src="sparkle" />
      <Sfx at={870} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 17 — "Bilik darjah telah berubah", 34 s. Music: Apple Cider (from the start). Opens on a drawn study desk. */
export const T17_FRAMES = 1020
export function T17Classroom(props: CampaignProps) {
  const t = TT3.t17
  const OPEN = 150
  return (
    <Frame vo={vo('T17')} music="apple-cider.mp3" from={0} total={T17_FRAMES} subsUntil={900}>
      <Sequence durationInFrames={200}>
        <StudyDesk src="tt-v5-aerial" from={0.5} open={OPEN} />
      </Sequence>
      <Head from={10} len={140} text={t.hook} size={92} delay={10} />
      <Cuts at={200} cuts={[[145, { src: 'tt-v5-aerial', from: 0.5 + (200 - (OPEN - 4)) / 30, whip: false }]]} />
      <Head from={200} len={145} text={t.welcome} size={84} />
      <Cuts
        at={345}
        cuts={[
          [75, { src: 'tt-v8-pick', from: 0.6, rate: 1.2, card: { scale: 0.78, y: 190 } }],
          [60, { src: 'tt-battle-maths', from: 1 }],
          [70, { src: 'tt-v8-japanese', from: 1.5, lift: -700 }],
          [60, { src: 'tt-battle-science', from: 2, lift: -140 }],
        ]}
      />
      <Head from={345} len={135} text={t.explore} size={100} />
      <Head from={480} len={130} text={t.subjects} size={100} />
      <Cuts
        at={610}
        cuts={[
          [100, { src: 'tt-levelup', from: 18, zoom: [1.08, 1.16], focus: [0.5, 0.62], lift: 260 }],
          [50, { src: 'tt-pet', from: 2.2 }],
          [50, { src: 'tt-v9-journal', from: 0.5, lift: -350 }],
        ]}
      />
      <Head from={610} len={200} text={t.further} size={96} />
      <Sequence from={810} durationInFrames={90}>
        <LogoReveal y={1040} width={820} />
      </Sequence>
      <Sequence from={810} durationInFrames={90}>
        <Caption text={t.where} y={560} size={80} plate delay={6} stagger={4} />
      </Sequence>
      <End at={900} props={props} lines={t.end} />
      <Sfx at={OPEN - 10} src="sparkle" />
      <Sfx at={OPEN} src="portal" volume={0.6} />
      <Sfx at={345} src="tap" />
      <Sfx at={420} src="whoosh" volume={0.45} />
      <Sfx at={480} src="pop" volume={0.6} />
      <Sfx at={550} src="whoosh" volume={0.45} />
      <Sfx at={615} src="levelup" volume={0.7} />
      <Sfx at={810} src="gong" volume={0.5} />
      <Sfx at={900} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 18 — "Satu misi sehari", 31 s. Music: Apple Cider (from 0:20). Kind on purpose: no countdowns, no pressure. */
export const T18_FRAMES = 930
export function T18Daily(props: CampaignProps) {
  const t = TT3.t18
  return (
    <Frame vo={vo('T18')} music="apple-cider.mp3" from={20} total={T18_FRAMES} subsUntil={810}>
      <Cuts at={0} cuts={[[160, { src: 'tt-v5-sun', from: 2.5, whip: false, zoom: [1.06, 1] }]]} />
      <Sequence durationInFrames={160}>
        <MorningTint frames={160} />
      </Sequence>
      <Head from={0} len={160} text={t.hook} size={96} delay={8} />
      <Cuts at={160} cuts={[[180, { src: 'tt-v18-missions', from: 0.4, card: { scale: 0.78, y: 190 } }]]} />
      <Sequence from={160} durationInFrames={180}>
        <Caption text={t.challenge} y={250} size={84} plate />
      </Sequence>
      <Labels items={[[160, 180, t.labels.missions]]} />
      <Cuts
        at={340}
        cuts={[
          [70, { src: 'tt-battle-maths', from: 1 }],
          [75, { src: 'tt-v8-battle-2', from: 1.2, rate: 1.2 }],
          [75, { src: 'tt-battle-language', from: 1 }],
        ]}
      />
      <Head from={340} len={220} text={t.daily} size={96} />
      <Cuts at={560} cuts={[[120, { src: 'tt-v18-missions', from: 3.5, card: { scale: 0.78, y: 190 } }], [130, { src: 'tt-v9-hero', from: 0.3 }]]} />
      <Sequence from={560} durationInFrames={250}>
        <Caption text={t.steps} y={250} size={80} plate />
      </Sequence>
      <Labels items={[[560, 120, t.labels.rest]]} />
      <End at={810} props={props} lines={t.end} />
      <Sfx at={4} src="sparkle" volume={0.6} />
      <Sfx at={160} src="bell" volume={0.5} />
      {[340, 410, 485].map((f) => (
        <Sfx key={f} at={f} src="whoosh" volume={0.45} />
      ))}
      <Sfx at={580} src="coins" />
      <Sfx at={810} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 19 — "Komuniti untuk setiap pengembara", 34 s. Music: Town Theme (from the start). */
export const T19_FRAMES = 1020
export function T19Community(props: CampaignProps) {
  const t = TT3.t19
  const L = t.labels
  return (
    <Frame vo={vo('T19')} music="town-theme.mp3" from={0} total={T19_FRAMES} subsUntil={900}>
      <Cuts at={0} cuts={[[70, { src: 'tt-creator', from: 0.3, whip: false, lift: -260 }], [130, { src: 'tt-v12-group', from: 0.2 }]]} />
      <Head from={0} len={200} text={t.hook} size={104} delay={8} />
      <Labels items={[[0, 70, L.looks]]} />
      <Cuts
        at={200}
        cuts={[
          [90, { src: 'tt-v12-arrive', from: 3.6 }],
          [50, { src: 'tt-friend-accept', from: 1.4 }],
          [60, { src: 'tt-chat', from: 2.5 }],
        ]}
      />
      <Head from={200} len={200} text={t.meet} size={100} />
      <Labels items={[[340, 60, L.chat]]} />
      <Cuts at={400} cuts={[[70, { src: 'tt-party-invite', from: 1.6 }], [140, { src: 'tt-boss', from: 20 }]]} />
      <Head from={400} len={210} text={t.help} size={96} />
      <Labels items={[[400, 70, L.party]]} />
      <Cuts at={610} cuts={[[150, { src: 'tt-v19-card', from: 0.9, whip: false }]]} />
      <Head from={610} len={150} text={t.respect} size={84} />
      <Labels items={[[610, 150, L.safety]]} />
      <Cuts at={760} cuts={[[140, { src: 'tt-meet', from: 4, whip: false }]]} />
      <Head from={760} len={140} text={t.one} size={92} />
      <End at={900} props={props} lines={t.end} />
      <Sfx at={4} src="sparkle" />
      <Sfx at={70} src="whoosh" volume={0.5} />
      <Sfx at={200} src="pop" />
      <Sfx at={290} src="tap" />
      <Sfx at={400} src="bell" volume={0.5} />
      <Sfx at={470} src="slash" />
      <Sfx at={610} src="tap" />
      <Sfx at={760} src="sparkle" />
      <Sfx at={900} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 20 — "Masa depan pembelajaran ialah pengembaraan", 40 s, the flagship. Music: Fairy Adventure (from 1:40). */
export const T20_FRAMES = 1200
export function T20Flagship(props: CampaignProps) {
  const t = TT3.t20
  return (
    <Frame vo={vo('T20')} music="fairy-adventure.ogg" from={100} total={T20_FRAMES} subsUntil={1080}>
      <Cuts at={0} cuts={[[170, { src: 'tt-v5-aerial', from: 2.5, whip: false, zoom: [1, 1.1] }]]} />
      <Sequence durationInFrames={170}>
        <Sparkles count={30} seed="t20" color="#fff3c0" />
        <LightOpen frames={80} />
      </Sequence>
      <Head from={30} len={140} text={t.hook} size={88} delay={30} />
      <Cuts at={170} cuts={[[90, { src: 'tt-lab-dropin', from: 0.5 }], [85, { src: 'tt-walk', from: 2.2 }]]} />
      <Head from={170} len={175} text={t.explore} size={92} />
      <Cuts
        at={345}
        cuts={[
          [60, { src: 'tt-v9-quest', from: 2.5, lift: 630 }],
          [60, { src: 'tt-battle-maths', from: 1 }],
          [60, { src: 'tt-v8-japanese', from: 1.5, lift: -700 }],
        ]}
      />
      <Head from={345} len={180} text={t.discover} size={92} />
      <Cuts
        at={525}
        cuts={[
          [60, { src: 'tt-levelup', from: 18, zoom: [1.08, 1.16], focus: [0.5, 0.62], lift: 260 }],
          [60, { src: 'tt-v6-house', from: 3, rate: 1.3 }],
          [55, { src: 'tt-v9-wear', from: 1.5 }],
        ]}
      />
      <Head from={525} len={175} text={t.build} size={110} />
      <Cuts at={700} cuts={[[60, { src: 'tt-meet', from: 5 }], [60, { src: 'tt-boss', from: 66.5 }]]} />
      <Sequence from={820} durationInFrames={60}>
        <SideBySide left={{ src: 'tt-v13-duel-a', from: 21.5 }} right={{ src: 'tt-v13-duel-b', from: 23.6 }} names={['AINA', 'HAFIZ']} />
      </Sequence>
      <Head from={700} len={180} text={t.share} size={100} />
      <Sequence from={880} durationInFrames={70}>
        <MonitorFrame src="tt-v7-desktop-walk" from={0.5} />
      </Sequence>
      <Sequence from={950} durationInFrames={70}>
        <PhoneFrame src="tt-v7-joystick" from={0.4} />
      </Sequence>
      <Head from={880} len={140} text={t.way} size={110} />
      <Labels items={[[880, 70, t.labels.desktop], [950, 70, t.labels.phone]]} />
      <Sequence from={1020} durationInFrames={60}>
        <LogoReveal y={1040} width={860} />
      </Sequence>
      <Sequence from={1020} durationInFrames={60}>
        <Caption text={TT3.tagline} y={560} size={80} plate delay={6} stagger={4} />
      </Sequence>
      <End at={1080} props={props} lines={t.end} />
      <Sfx at={0} src="boom" volume={0.6} />
      <Sfx at={30} src="sparkle" />
      <Sfx at={170} src="whoosh" volume={0.5} />
      <Sfx at={345} src="bell" volume={0.5} />
      <Sfx at={525} src="levelup" volume={0.7} />
      <Sfx at={700} src="pop" />
      <Sfx at={820} src="whoosh" volume={0.5} />
      <Sfx at={880} src="pop" />
      <Sfx at={950} src="pop" />
      <Sfx at={1020} src="gong" volume={0.5} />
      <Sfx at={1080} src="finale" volume={0.9} />
    </Frame>
  )
}
