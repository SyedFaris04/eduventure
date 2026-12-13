import { AbsoluteFill, Freeze, interpolate, Sequence, useCurrentFrame } from 'remotion'
import { Caption } from '../components/Caption'
import { Sfx, type CampaignProps, type VoiceLine } from '../components/EndCard'
import { LogoReveal } from '../components/TikTok'
import { BeforeAfter, MonitorFrame } from '../components/TikTok2'
import { LightOpen, StudyDesk } from '../components/TikTok3'
import { CodePanel, Countdown, DocCard, FadeOut, MythCard, PageTurn, ParticleReveal, ScreenZoom, Terminal, TwoDevices } from '../components/TikTok4'
import { Clip, Flash, PhoneFrame, Sparkles } from '../components/Visuals'
import { TT3, TT4 } from '../tiktok/copy'
import VO from '../voiceover/tt4.json'
import { Cuts, End, Frame, Head, Labels, type ClipProps } from './TikTokSeries2'

// TikTok videos 21–30 (Dec 2026, storyboards/tiktok-series-4.md): ten Malay videos with music, on-screen text and a
// Malay voice-over (source/voiceover/tt4.json) that doubles as the subtitles. One hero, Sofea, in every gameplay shot
// (source/recording/tt-v21-hero.capture.ts), so her look never changes. Other real footage: the live website, the duel
// of video 13 (its real science question), and the 21 Nov 2026 clips as the "before" in video 26. The drawn pieces
// are the logo, labels, the opening particle, a screen, the roadmap page, code and test output (copied as written),
// a countdown, the myth card, a notebook page, device frames and a fade.

const vo = (k: keyof typeof VO) => VO[k] as unknown as VoiceLine[]
const BATTLE = -250 // battle panels sit lower, under a headline

/** A held frame of a recording (a pause, for the countdown), pushed in slowly. */
export function Hold({ clip, len, push = 0.05 }: { clip: ClipProps; len: number; push?: number }) {
  const frame = useCurrentFrame()
  const s = interpolate(frame, [0, len], [1, 1 + push], { extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ transform: `scale(${s})`, transformOrigin: '50% 45%' }}>
      <Freeze frame={0}>
        <Clip whip={false} zoom={[1, 1]} {...clip} />
      </Freeze>
    </AbsoluteFill>
  )
}

/** VIDEO 21 — "Apa yang akan anda temui hari ini?", 33 s. Music: Fairy Adventure (from the start). */
export const T21_FRAMES = 990
export function T21Discover(props: CampaignProps) {
  const t = TT4.t21
  return (
    <Frame vo={vo('T21')} music="fairy-adventure.ogg" from={0} total={T21_FRAMES} subsUntil={840}>
      <Cuts at={0} cuts={[[150, { src: 'tt-v21-reveal', from: 7.7, rate: 0.25, whip: false, zoom: [1.3, 1.02] }]]} />
      <Sequence durationInFrames={150}>
        <Sparkles count={26} seed="t21" color="#dff4ff" />
        <ParticleReveal open={28} frames={100} />
      </Sequence>
      <Head from={70} len={80} text={t.hook} size={88} delay={4} />
      <Cuts at={150} cuts={[[90, { src: 'tt-v29-walk', from: 0.3 }], [90, { src: 'tt-v24-walk', from: 0.4 }]]} />
      <Head from={150} len={180} text={t.explore} size={100} />
      <Cuts
        at={330}
        cuts={[
          [80, { src: 'tt-v24-battle-1', from: 3.2, lift: BATTLE }],
          [80, { src: 'tt-v24-island', from: 1.5 }],
          [80, { src: 'tt-v24-meet', from: 3 }],
        ]}
      />
      {[330, 410, 490].map((at) => (
        <Sequence key={at} from={at} durationInFrames={8}>
          <Flash frames={8} />
        </Sequence>
      ))}
      <Head from={330} len={80} text={t.three[0]} size={110} />
      <Head from={410} len={80} text={t.three[1]} size={110} />
      <Head from={490} len={80} text={t.three[2]} size={110} />
      <Cuts at={570} cuts={[[270, { src: 'tt-v21-reveal', from: 0, whip: false, zoom: [1, 1.04] }]]} />
      <Head from={580} len={120} text={t.begin} size={96} />
      <End at={840} props={props} lines={t.end} />
      <Sfx at={8} src="sparkle" volume={0.6} />
      <Sfx at={30} src="portal" volume={0.6} />
      <Sfx at={150} src="whoosh" volume={0.5} />
      <Sfx at={330} src="pop" />
      <Sfx at={410} src="pop" />
      <Sfx at={490} src="pop" />
      <Sfx at={570} src="gong" volume={0.5} />
      <Sfx at={840} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 22 — "30 saat dalam EDUVENTURE", exactly 30 s, a cut every one to two seconds. Music: Plains Stage. */
export const T22_FRAMES = 900
export function T2230Seconds(props: CampaignProps) {
  const t = TT4.t22
  return (
    <Frame vo={vo('T22')} music="plains-stage.ogg" from={0} total={T22_FRAMES} subsUntil={830}>
      <Cuts at={0} cuts={[[45, { src: 'tt-v30-hero', from: 0.5, zoom: [1.15, 1.05] }], [45, { src: 'tt-v29-walk', from: 3.5 }]]} />
      <Head from={0} len={90} text={t.hook} size={100} delay={0} />
      <Cuts
        at={90}
        cuts={[
          [40, { src: 'tt-v24-walk', from: 0.5 }],
          [35, { src: 'tt-v30-hero', from: 3.5 }],
          [40, { src: 'tt-v24-sail', from: 1.5 }],
          [35, { src: 'tt-v29-walk', from: 1 }],
        ]}
      />
      <Head from={90} len={150} text={t.explore} size={100} />
      <Cuts
        at={240}
        cuts={[
          [45, { src: 'tt-v24-battle-1', from: 3.2, lift: BATTLE }],
          [40, { src: 'tt-v29-battle', from: 4.8 }],
          [35, { src: 'tt-v24-battle-2', from: 15, lift: BATTLE }],
          [30, { src: 'tt-v24-battle-1', from: 15.2 }],
        ]}
      />
      <Head from={240} len={150} text={t.learn} size={96} />
      <Cuts
        at={390}
        cuts={[
          [40, { src: 'tt-v24-sail', from: 7.3 }],
          [40, { src: 'tt-v24-island', from: 1 }],
          [40, { src: 'tt-v24-collect', from: 1 }],
          [30, { src: 'tt-v24-island', from: 5 }],
        ]}
      />
      <Head from={390} len={150} text={t.build} size={96} />
      <Cuts at={540} cuts={[[50, { src: 'tt-v24-meet', from: 1 }], [50, { src: 'tt-v24-meet', from: 4 }], [50, { src: 'tt-v24-meet', from: 7 }]]} />
      <Head from={540} len={150} text={t.play} size={110} />
      <Cuts
        at={690}
        cuts={[
          [45, { src: 'tt-v29-report', from: 6.4, lift: -100 }],
          [45, { src: 'tt-v24-battle-1', from: 18.6, lift: 150 }], // "Naik tahap!" above the subtitles
          [50, { src: 'tt-v21-reveal', from: 5 }],
        ]}
      />
      <Head from={690} len={140} text={t.grow} size={110} />
      <End at={830} props={props} lines={t.end} />
      <Sfx at={0} src="boom" volume={0.5} />
      {[90, 240, 390, 540, 690].map((at) => (
        <Sfx key={at} at={at} src="whoosh" volume={0.5} />
      ))}
      <Sfx at={262} src="correct" volume={0.6} />
      <Sfx at={430} src="coins" />
      <Sfx at={735} src="levelup" volume={0.6} />
      <Sfx at={830} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 23 — "Boleh anda jawab?", 30 s: a real question from the game, five seconds to think, then the answer. */
export const T23_FRAMES = 900
export function T23Challenge(props: CampaignProps) {
  const t = TT4.t23
  const DUEL = -230 // the duel's question, lowered under the headline
  return (
    <Frame vo={vo('T23')} music="plains-stage.ogg" from={20} total={T23_FRAMES} subsUntil={790}>
      {/* Hafiz's screen in the duel of video 13, round 3, before anyone answers (no option highlighted) */}
      <Sequence durationInFrames={480}>
        <Hold clip={{ src: 'tt-v13-duel-b', from: 19.0, lift: DUEL }} len={480} />
      </Sequence>
      <Head from={0} len={60} text={t.stop} size={116} delay={0} />
      <Head from={60} len={270} text={t.can} size={92} />
      <Labels items={[[114, 216, t.labels.real]]} />
      <Head from={330} len={150} text={t.five} size={110} />
      <Sequence from={330} durationInFrames={150}>
        <Countdown from={5} x={540} y={1240} size={210} />
      </Sequence>
      {/* Aina's screen, the same round: she picks B and the game marks it and explains why */}
      <Cuts at={480} cuts={[[90, { src: 'tt-v13-duel-a', from: 21.9, lift: DUEL, zoom: [1.03, 1.03] }]]} />
      <Sequence from={570} durationInFrames={90}>
        <Hold clip={{ src: 'tt-v13-duel-a', from: 24.9, lift: DUEL, zoom: [1.03, 1.03] }} len={90} push={0.02} />
      </Sequence>
      <Head from={480} len={80} text={t.right} size={100} />
      <Labels items={[[560, 100, t.labels.answer]]} y={190} />
      <Cuts at={660} cuts={[[65, { src: 'tt-v24-battle-1', from: 1.2, lift: BATTLE }], [65, { src: 'tt-v24-battle-1', from: 15 }]]} />
      <Head from={660} len={130} text={t.imagine} size={88} />
      <End at={790} props={props} lines={t.end} />
      <Sfx at={0} src="boom" volume={0.6} />
      <Sfx at={114} src="bell" volume={0.5} />
      {[330, 360, 390, 420, 450].map((at) => (
        <Sfx key={at} at={at} src="tap" volume={0.7} />
      ))}
      <Sfx at={496} src="correct" />
      <Sfx at={660} src="whoosh" volume={0.5} />
      <Sfx at={790} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 24 — "Sehari dalam EDUVENTURE", 39 s: one ordinary session, in order. Music: Town Theme. */
export const T24_FRAMES = 1170
export function T24Day(props: CampaignProps) {
  const t = TT4.t24
  return (
    <Frame vo={vo('T24')} music="town-theme.mp3" from={0} total={T24_FRAMES} subsUntil={1060}>
      <Sequence durationInFrames={150}>
        <ScreenZoom src="tt-v24-open" from={1.6} frames={70} still={20} />
      </Sequence>
      <Head from={10} len={140} text={t.pov} size={84} delay={10} />
      <Cuts at={150} cuts={[[60, { src: 'tt-v24-open', from: 7.3 }], [120, { src: 'tt-v24-walk', from: 0.3 }]]} />
      <Head from={150} len={180} text={t.explore} size={100} />
      <Cuts
        at={330}
        cuts={[
          [90, { src: 'tt-v24-battle-1', from: 0.6, lift: BATTLE }],
          [60, { src: 'tt-v24-battle-1', from: 3.4, lift: BATTLE }],
          [60, { src: 'tt-v24-battle-1', from: 14.6 }],
        ]}
      />
      <Head from={330} len={210} text={t.challenge} size={100} />
      <Cuts at={540} cuts={[[60, { src: 'tt-v24-sail', from: 1 }], [60, { src: 'tt-v24-sail', from: 7.2 }], [90, { src: 'tt-v24-collect', from: 0.5 }]]} />
      <Head from={540} len={210} text={t.island} size={100} />
      <Labels items={[[660, 90, t.labels.collect]]} />
      <Cuts at={750} cuts={[[110, { src: 'tt-v24-meet', from: 0.5 }], [110, { src: 'tt-v24-meet', from: 5 }]]} />
      <Labels items={[[760, 200, t.labels.friend]]} />
      <Cuts at={970} cuts={[[90, { src: 'tt-v21-reveal', from: 2, whip: false }]]} />
      <Head from={880} len={180} text={t.never} size={110} />
      <End at={1060} props={props} lines={t.end} />
      <Sfx at={30} src="tap" />
      <Sfx at={150} src="whoosh" volume={0.5} />
      <Sfx at={330} src="bell" volume={0.5} />
      <Sfx at={540} src="whoosh" volume={0.5} />
      <Sfx at={680} src="coins" />
      <Sfx at={750} src="pop" />
      <Sfx at={1060} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 25 — "Lebih daripada sekadar permainan", 38 s: a notebook page turns into the game; ends in a fade. */
export const T25_FRAMES = 1140
export function T25MoreThan(props: CampaignProps) {
  const t = TT4.t25
  return (
    <Frame vo={vo('T25')} music="apple-cider.mp3" from={0} total={T25_FRAMES} subsUntil={1020}>
      <Sequence durationInFrames={180}>
        <StudyDesk src="tt-v29-walk" from={0} open={400} />
      </Sequence>
      <Head from={15} len={165} text={t.what} size={88} delay={10} />
      <Cuts at={180} cuts={[[90, { src: 'tt-v29-walk', from: 0.5, whip: false }], [90, { src: 'tt-v24-walk', from: 2 }]]} />
      <Sequence from={180} durationInFrames={40}>
        <PageTurn frames={30} />
      </Sequence>
      <Head from={200} len={160} text={t.worlds} size={88} />
      {/* a wrong answer: the game says why, then the next one is right */}
      <Cuts at={360} cuts={[[120, { src: 'tt-v24-battle-2', from: 2.7, lift: 330 }], [120, { src: 'tt-v24-battle-2', from: 9.4, lift: BATTLE }]]} />
      <Labels items={[[380, 100, t.labels.why]]} />
      <Head from={480} len={120} text={t.every} size={88} />
      <Cuts
        at={600}
        cuts={[
          [75, { src: 'tt-v29-report', from: 6.0, lift: -100 }],
          [95, { src: 'tt-v24-battle-1', from: 18.3, lift: 150 }],
          [100, { src: 'tt-v24-island', from: 2 }],
        ]}
      />
      <Head from={600} len={270} text={t.grow} size={88} />
      <Cuts at={870} cuts={[[75, { src: 'tt-v24-meet', from: 4 }], [75, { src: 'tt-v21-reveal', from: 4, whip: false }]]} />
      <Head from={870} len={150} text={t.three} size={100} />
      <Sequence from={870} durationInFrames={150}>
        <FadeOut len={150} frames={24} />
      </Sequence>
      <End at={1020} props={props} lines={t.end} />
      <Sfx at={180} src="whoosh" volume={0.6} />
      <Sfx at={392} src="hit" volume={0.5} />
      <Sfx at={500} src="correct" />
      <Sfx at={600} src="levelup" volume={0.6} />
      <Sfx at={870} src="sparkle" />
      <Sfx at={1020} src="finale" volume={0.9} />
    </Frame>
  )
}

const ROADMAP = [
  '0. Setup | Project folder, git, tools, Supabase connected',
  '1. Foundation | Loading screen, welcome page, accounts, academic onboarding, character creator',
  '2. Playable game | Greenhaven Village: walk, talk, fight monsters by answering, earn XP and gold',
  '3. Education | 500-question bank, review workflow, adaptive practice, missions, streaks',
  '4. Customization | Inventory, shop, equipment, pets, personal island, skill tree',
]
const LEVELS_TS = `/** XP needed to go from \`level\` to \`level + 1\`. Mirrors public.xp_to_next() in the database. */
export const xpToNext = (level: number) => Math.round(100 * level ** 1.5)

/** Level and position inside it for a total XP amount. Mirrors public.level_for_xp(). */
export function levelProgress(totalXp: number): { level: number; into: number; needed: number } {
  let level = 1
  let rest = Math.max(0, Math.floor(totalXp))
  while (rest >= xpToNext(level)) {
    rest -= xpToNext(level)
    level++
  }
  return { level, into: rest, needed: xpToNext(level) }
}`
const TESTS = ['$ npm test', ' Test Files  176 passed (176)', '      Tests  898 passed | 1 skipped (899)']

/** VIDEO 26 — "Dari idea ke MMORPG", 38 s: the real plan, code and tests, then the game then and now. */
export const T26_FRAMES = 1140
export function T26Idea(props: CampaignProps) {
  const t = TT4.t26
  return (
    <Frame vo={vo('T26')} music="town-theme.mp3" from={20} total={T26_FRAMES} subsUntil={1020}>
      <Sequence durationInFrames={180}>
        <DocCard title="docs/ROADMAP.md" lines={ROADMAP} />
      </Sequence>
      <Head from={10} len={170} text={t.idea} size={92} delay={8} />
      <Labels items={[[30, 150, t.labels.plan]]} />
      <Sequence from={180} durationInFrames={210}>
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, #2c2620 0%, #0f0c0a 80%)' }} />
        <CodePanel file="src/game/levels.ts" code={LEVELS_TS} y={600} />
      </Sequence>
      <Sequence from={290} durationInFrames={100}>
        <Terminal lines={TESTS} y={1040} every={12} />
      </Sequence>
      <Head from={180} len={210} text={t.made} size={88} />
      <Labels items={[[190, 100, t.labels.code], [300, 90, t.labels.tests]]} />
      <Sequence from={390} durationInFrames={120}>
        <BeforeAfter before={{ src: 'game-battle-1', from: 4 }} after={{ src: 'tt-v24-battle-1', from: 4 }} labels={t.ba} sweep={[20, 80]} />
      </Sequence>
      <Sequence from={510} durationInFrames={120}>
        <BeforeAfter before={{ src: 'lab-kampung', from: 2 }} after={{ src: 'tt-v29-walk', from: 0.5 }} labels={t.ba} sweep={[20, 80]} />
      </Sequence>
      <Head from={390} len={240} text={t.better} size={76} />
      <Cuts at={630} cuts={[[80, { src: 'tt-v24-meet', from: 4 }], [80, { src: 'tt-v24-island', from: 3 }], [80, { src: 'tt-site-apk', from: 0.5 }]]} />
      <Head from={630} len={240} text={t.mmo} size={88} />
      <Labels items={[[790, 80, t.labels.web]]} />
      <Cuts at={870} cuts={[[150, { src: 'tt-v21-reveal', from: 3, whip: false }]]} />
      <Sequence from={930} durationInFrames={90}>
        <LogoReveal y={1020} width={820} />
      </Sequence>
      <Head from={870} len={150} text={t.begin} size={100} />
      <End at={1020} props={props} lines={t.end} />
      <Sfx at={10} src="plop" />
      <Sfx at={180} src="whoosh" volume={0.5} />
      <Sfx at={296} src="correct" volume={0.6} />
      <Sfx at={390} src="whoosh" volume={0.5} />
      <Sfx at={630} src="pop" />
      <Sfx at={930} src="gong" volume={0.5} />
      <Sfx at={1020} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 27 — "Satu dunia, dua cara bermain", 33 s: the same hero on a computer and on a phone. Music: Plains Stage. */
export const T27_FRAMES = 990
export function T27TwoWays(props: CampaignProps) {
  const t = TT4.t27
  return (
    <Frame vo={vo('T27')} music="plains-stage.ogg" from={30} total={T27_FRAMES} subsUntil={875}>
      <Sequence durationInFrames={150}>
        <TwoDevices desktop={{ src: 'tt-v27-desktop', from: 0.2 }} phone={{ src: 'tt-v27-phone', from: 0.4 }} />
      </Sequence>
      <Head from={10} len={140} text={t.one} size={110} delay={6} />
      <Sequence from={150} durationInFrames={240}>
        <MonitorFrame src="tt-v27-desktop" from={0.2} rate={0.75} />
      </Sequence>
      <Head from={150} len={240} text={t.desktop} size={104} />
      <Labels items={[[170, 220, t.labels.keys]]} />
      <Sequence from={390} durationInFrames={240}>
        <PhoneFrame src="tt-v27-phone" from={0.3} rate={0.75} />
      </Sequence>
      <Head from={390} len={240} text={t.phone} size={104} />
      <Labels items={[[410, 220, t.labels.touch]]} />
      <Sequence from={630} durationInFrames={245}>
        <TwoDevices desktop={{ src: 'tt-v27-desktop', from: 0.2 }} phone={{ src: 'tt-v27-phone', from: 0.3 }} rate={0.72} />
      </Sequence>
      <Head from={630} len={245} text={t.choice} size={92} />
      <End at={875} props={props} lines={t.end} />
      <Sfx at={0} src="pop" />
      <Sfx at={150} src="whoosh" volume={0.5} />
      <Sfx at={390} src="whoosh" volume={0.5} />
      <Sfx at={630} src="sparkle" />
      <Sfx at={875} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 28 — "Mitos lawan realiti", 33 s. Music: Fairy Adventure (from 0:20). */
export const T28_FRAMES = 990
export function T28Myth(props: CampaignProps) {
  const t = TT4.t28
  return (
    <Frame vo={vo('T28')} music="fairy-adventure.ogg" from={20} total={T28_FRAMES} subsUntil={885}>
      <Sequence durationInFrames={180}>
        <MythCard strike={150} />
      </Sequence>
      <Head from={8} len={172} text={t.myth} size={88} delay={6} />
      <Cuts at={180} cuts={[[180, { src: 'tt-v21-reveal', from: 1.5, whip: false, zoom: [1.06, 1.0] }]]} />
      <Sequence from={180} durationInFrames={10}>
        <Flash frames={10} />
      </Sequence>
      <Head from={180} len={180} text={t.reality} size={84} />
      <Cuts at={360} cuts={[[75, { src: 'tt-v24-walk', from: 1 }], [75, { src: 'tt-v29-walk', from: 2.5 }]]} />
      <Head from={360} len={150} text={t.explore} size={100} />
      <Cuts at={510} cuts={[[90, { src: 'tt-v29-battle', from: 1.4 }], [90, { src: 'tt-v29-battle', from: 14.4 }]]} />
      <Head from={510} len={180} text={t.learn} size={88} />
      <Cuts at={690} cuts={[[100, { src: 'tt-v24-meet', from: 2 }], [95, { src: 'tt-v24-meet', from: 5.5 }]]} />
      <Head from={690} len={195} text={t.together} size={100} />
      <End at={885} props={props} lines={t.end} />
      <Sfx at={150} src="boom" volume={0.7} />
      <Sfx at={180} src="sparkle" />
      <Sfx at={360} src="whoosh" volume={0.5} />
      <Sfx at={540} src="correct" volume={0.6} />
      <Sfx at={690} src="pop" />
      <Sfx at={885} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 29 — "5 minit pertama anda", 39 s: from the website to the first quest, as a new player sees it. */
export const T29_FRAMES = 1170
export function T29FirstMinutes(props: CampaignProps) {
  const t = TT4.t29
  return (
    <Frame vo={vo('T29')} music="apple-cider.mp3" from={30} total={T29_FRAMES} subsUntil={1080}>
      <Cuts at={0} cuts={[[150, { src: 'tt-site-play', from: 0.2, whip: false, zoom: [1.0, 1.06] }]]} />
      <Head from={0} len={150} text={t.hook} size={92} delay={4} />
      <Labels items={[[20, 130, t.labels.site]]} />
      <Cuts
        at={150}
        cuts={[
          [60, { src: 'tt-v29-start', from: 2.2 }],
          [60, { src: 'tt-v29-start', from: 5.2 }],
          [60, { src: 'tt-v29-signup', from: 8.5, rate: 1.5 }],
        ]}
      />
      <Head from={150} len={180} text={t.steps[0]} size={84} />
      <Labels items={[[215, 55, t.labels.start]]} />
      <Cuts
        at={330}
        cuts={[
          [90, { src: 'tt-v29-creator', from: 0.2, rate: 1.5 }],
          [50, { src: 'tt-v29-creator', from: 9.6 }],
          [40, { src: 'tt-v29-creator', from: 12.4 }],
        ]}
      />
      <Head from={330} len={180} text={t.steps[1]} size={84} />
      <Labels items={[[340, 100, t.labels.creator]]} />
      <Cuts at={510} cuts={[[70, { src: 'tt-v29-world', from: 3.6 }], [50, { src: 'tt-v29-world', from: 10.6 }], [60, { src: 'tt-v29-walk', from: 1 }]]} />
      <Head from={510} len={180} text={t.steps[2]} size={84} />
      <Labels items={[[520, 160, t.labels.keys]]} />
      <Cuts
        at={690}
        cuts={[
          [90, { src: 'tt-v29-quest', from: 1.2, lift: 630 }], // Tok Rowan's dialog kept above the subtitles
          [60, { src: 'tt-v29-battle', from: 1.2 }],
          [60, { src: 'tt-v29-battle', from: 4.8 }],
        ]}
      />
      <Head from={690} len={210} text={t.steps[3]} size={84} />
      <Labels items={[[700, 90, t.labels.quest]]} />
      <Cuts at={900} cuts={[[60, { src: 'tt-v29-battle', from: 14.6 }], [60, { src: 'tt-v29-report', from: 6.4, lift: -100 }], [60, { src: 'tt-v29-reward', from: 0.5, lift: -100 }]]} />
      <Head from={900} len={180} text={t.starts} size={92} />
      <End at={1080} props={props} lines={t.end} />
      <Sfx at={20} src="tap" />
      <Sfx at={150} src="whoosh" volume={0.5} />
      <Sfx at={330} src="whoosh" volume={0.5} />
      <Sfx at={510} src="whoosh" volume={0.5} />
      <Sfx at={690} src="bell" volume={0.5} />
      <Sfx at={900} src="levelup" volume={0.6} />
      <Sfx at={1080} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 30 — "Video rasmi EDUVENTURE", 40 s, the flagship. Music: Fairy Adventure (from 1:40). */
export const T30_FRAMES = 1200
export function T30Official(props: CampaignProps) {
  const t = TT4.t30
  return (
    <Frame vo={vo('T30')} music="fairy-adventure.ogg" from={100} total={T30_FRAMES} subsUntil={1110}>
      <Cuts at={0} cuts={[[150, { src: 'tt-v24-island', from: 0, whip: false, zoom: [1, 1.1] }]]} />
      <Sequence durationInFrames={150}>
        <Sparkles count={30} seed="t30" color="#fff3c0" />
        <LightOpen frames={80} />
      </Sequence>
      <Head from={30} len={120} text={t.change} size={88} delay={30} />
      <Cuts at={150} cuts={[[90, { src: 'tt-v30-hero', from: 0.3, whip: false }], [55, { src: 'tt-v24-sail', from: 1.5 }], [35, { src: 'tt-v24-walk', from: 3 }]]} />
      <Head from={150} len={180} text={t.world} size={100} />
      <Cuts
        at={330}
        cuts={[
          [60, { src: 'tt-v24-battle-1', from: 3.2, lift: BATTLE }],
          [60, { src: 'tt-v29-battle', from: 4.8 }],
          [60, { src: 'tt-v24-battle-2', from: 15, lift: BATTLE }],
        ]}
      />
      <Head from={330} len={180} text={t.knowledge} size={100} />
      <Cuts at={510} cuts={[[60, { src: 'tt-v29-report', from: 6.4, lift: -100 }], [60, { src: 'tt-v24-island', from: 5.5 }], [60, { src: 'tt-v24-collect', from: 1 }]]} />
      <Head from={510} len={180} text={t.build} size={92} />
      <Cuts at={690} cuts={[[75, { src: 'tt-v24-meet', from: 3 }], [75, { src: 'tt-v24-meet', from: 6.2 }]]} />
      <Head from={690} len={150} text={t.connect} size={92} />
      <Sequence from={840} durationInFrames={60}>
        <MonitorFrame src="tt-v27-desktop" from={0.5} />
      </Sequence>
      <Sequence from={900} durationInFrames={60}>
        <PhoneFrame src="tt-v27-phone" from={0.8} />
      </Sequence>
      <Head from={840} len={120} text={t.way} size={110} />
      <Labels items={[[840, 60, t.labels.desktop], [900, 60, t.labels.phone]]} />
      <Cuts at={960} cuts={[[150, { src: 'tt-v21-reveal', from: 2.5, whip: false }]]} />
      <Sequence from={1050} durationInFrames={60}>
        <LogoReveal y={1040} width={860} />
      </Sequence>
      <Sequence from={1050} durationInFrames={60}>
        <Caption text={TT3.tagline} y={560} size={80} plate delay={6} stagger={4} />
      </Sequence>
      <End at={1110} props={props} lines={t.end} />
      <Sfx at={0} src="boom" volume={0.6} />
      <Sfx at={30} src="sparkle" />
      <Sfx at={150} src="whoosh" volume={0.5} />
      <Sfx at={330} src="bell" volume={0.5} />
      <Sfx at={510} src="coins" />
      <Sfx at={690} src="pop" />
      <Sfx at={840} src="pop" />
      <Sfx at={900} src="pop" />
      <Sfx at={1050} src="gong" volume={0.5} />
      <Sfx at={1110} src="finale" volume={0.9} />
    </Frame>
  )
}
