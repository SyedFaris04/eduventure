import { AbsoluteFill, Sequence } from 'remotion'
import { Caption } from '../components/Caption'
import { Sfx, type CampaignProps, type VoiceLine } from '../components/EndCard'
import { LogoReveal } from '../components/TikTok'
import { LightOpen, StudyDesk } from '../components/TikTok3'
import { Countdown, ParticleReveal } from '../components/TikTok4'
import { Dim, ShowdownTitle } from '../components/TikTok5'
import { Glyphs, QuizCard } from '../components/TikTok6'
import { Flash, Sparkles, Tag } from '../components/Visuals'
import { TT6 } from '../tiktok/copy'
import VO from '../voiceover/tt6.json'
import { Cuts, End, Frame, Head, Labels } from './TikTokSeries2'
import { Hold } from './TikTokSeries4'

// TikTok videos 41–50 (Dec 2026, storyboards/tiktok-series-6.md): ten Malay videos with music, on-screen text and a
// Malay voice-over (source/voiceover/tt6.json) that doubles as the subtitles. One hero, Aisyah, in every new gameplay
// shot (source/recording/tt-v41-aisyah.capture.ts). Other real footage: video 48's playing together is series 5's
// Hana and Ravi (tt-v36-*, tt-v38-*). The drawn pieces are the logo, labels, the opening light, the study desk,
// floating subject symbols, the quiz card and countdown, the "in the game now / planned" tags and flashes.

const vo = (k: keyof typeof VO) => VO[k] as unknown as VoiceLine[]
const BATTLE = 0 // battle cards as recorded

const Flashes = ({ at }: { at: number[] }) => (
  <>
    {at.map((f) => (
      <Sequence key={f} from={f} durationInFrames={8}>
        <Flash frames={8} />
      </Sequence>
    ))}
  </>
)
/** A "real now" or "planned" tag at the top of the screen for a stretch of video 48. */
const Status = ({ from, len, planned = false }: { from: number; len: number; planned?: boolean }) => (
  <Sequence from={from} durationInFrames={len}>
    <Tag text={planned ? TT6.t48.tags.planned : TT6.t48.tags.real} tone={planned ? 'planned' : 'real'} at="top" />
  </Sequence>
)

const MATHS = ['π', '√', '∑', 'x²', '÷', '=', '∞', '%', '△', '+']
const SCIENCE = ['atom', 'H₂O', 'planet', 'CO₂', 'atom', 'O₂', 'planet', 'DNA']
const WORDS = ['A', 'abc', 'Aa', '?', 'kata', 'word', '“ ”', 'B']

/** VIDEO 41 — "Dunia sedang menanti anda", 45 s, cinematic. Music: Fairy Adventure (from the start). */
export const T41_FRAMES = 1350
export function T41World(props: CampaignProps) {
  const t = TT6.t41
  return (
    <Frame vo={vo('T41')} music="fairy-adventure.ogg" from={0} total={T41_FRAMES} subsUntil={1230}>
      <Cuts at={0} cuts={[[180, { src: 'tt-v41-aerial', from: 0, rate: 0.7, whip: false, zoom: [1.2, 1.02] }]]} />
      <Sequence durationInFrames={180}>
        <Sparkles count={24} seed="t41" color="#dff4ff" />
        <ParticleReveal open={40} frames={110} />
      </Sequence>
      <Head from={60} len={120} text={t.what} size={84} delay={6} />
      <Cuts at={180} cuts={[[110, { src: 'tt-v41-fly', from: 0.5, whip: false }], [100, { src: 'tt-v43-look', from: 3, rate: 0.8, whip: false }]]} />
      <Head from={180} len={210} text={t.discover} size={96} />
      <Labels items={[[200, 90, t.labels.village]]} y={1150} />
      <Cuts at={390} cuts={[[110, { src: 'tt-v43-walk', from: 0.5 }], [100, { src: 'tt-v43-npc', from: 3 }], [100, { src: 'tt-v44-battle-1', from: 2, lift: BATTLE }]]} />
      <Head from={390} len={310} text={t.explore} size={104} />
      <Labels items={[[500, 100, t.labels.elder]]} y={1150} />
      <Cuts
        at={700}
        cuts={[
          [80, { src: 'tt-v41-sail', from: 1 }],
          [70, { src: 'tt-v42-maths', from: 2, whip: false }],
          [70, { src: 'tt-v42-science', from: 2, whip: false }],
          [70, { src: 'tt-v42-language', from: 2, whip: false }],
          [70, { src: 'tt-v42-tech', from: 2, whip: false }],
        ]}
      />
      <Flashes at={[780, 850, 920, 990]} />
      <Head from={700} len={350} text={t.yours} size={92} />
      <Labels items={[[705, 70, t.labels.sail], [780, 70, t.labels.maths], [850, 70, t.labels.science], [920, 70, t.labels.language], [990, 60, t.labels.tech]]} />
      <Cuts at={1050} cuts={[[180, { src: 'tt-v41-pull', from: 0.5, rate: 0.8, whip: false }]]} />
      <Sequence from={1060} durationInFrames={170}>
        <Sparkles count={28} seed="t41b" color="#fff3c0" />
      </Sequence>
      <Sequence from={1090} durationInFrames={140}>
        <LogoReveal y={1000} width={860} />
      </Sequence>
      <Sequence from={1090} durationInFrames={140}>
        <Caption text={t.tagline} y={560} size={84} plate delay={8} stagger={4} />
      </Sequence>
      <End at={1230} props={props} lines={t.end} />
      <Sfx at={0} src="boom" volume={0.5} />
      <Sfx at={40} src="sparkle" />
      <Sfx at={180} src="whoosh" volume={0.5} />
      <Sfx at={390} src="pop" />
      <Sfx at={600} src="correct" volume={0.6} />
      <Sfx at={700} src="whoosh" volume={0.5} />
      <Sfx at={1050} src="sparkle" />
      <Sfx at={1090} src="gong" volume={0.45} />
      <Sfx at={1230} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 42 — "Satu permainan, pelbagai subjek", 40 s: one Guardian fight, round by round. Music: Plains Stage (0:00). */
export const T42_FRAMES = 1200
export function T42Subjects(props: CampaignProps) {
  const t = TT6.t42
  return (
    <Frame vo={vo('T42')} music="plains-stage.ogg" from={0} total={T42_FRAMES} subsUntil={1080}>
      <Sequence durationInFrames={150}>
        <StudyDesk src="tt-v42-boss" from={1} open={100} />
      </Sequence>
      <Head from={0} len={150} text={t.boring} size={88} delay={4} />
      {/* Each subject: the game's own round of the Guardian fight, then that subject's island; symbols drift over. */}
      <Cuts at={150} cuts={[[120, { src: 'tt-v42-boss', from: 3, lift: BATTLE }], [90, { src: 'tt-v42-maths', from: 3, whip: false }]]} />
      <Sequence from={270} durationInFrames={90}>
        <Glyphs items={MATHS} seed="maths" color="#ffe28a" />
      </Sequence>
      <Head from={150} len={210} text={t.maths} size={130} />
      <Labels items={[[275, 85, t.labels.island]]} />
      <Cuts at={360} cuts={[[120, { src: 'tt-v42-boss', from: 23.5, lift: BATTLE }], [90, { src: 'tt-v42-science', from: 3, whip: false }]]} />
      <Sequence from={480} durationInFrames={90}>
        <Glyphs items={SCIENCE} seed="science" color="#bfe9ff" />
      </Sequence>
      <Head from={360} len={210} text={t.science} size={130} />
      <Labels items={[[485, 85, t.labels.scienceIsland]]} />
      <Cuts at={570} cuts={[[70, { src: 'tt-v42-boss', from: 54.8, lift: BATTLE }], [70, { src: 'tt-v42-language', from: 3, whip: false }], [70, { src: 'tt-v42-boss', from: 61, lift: BATTLE }]]} />
      <Flashes at={[640, 710]} />
      <Sequence from={640} durationInFrames={70}>
        <Glyphs items={WORDS} seed="words" color="#ffd1ea" />
      </Sequence>
      <Head from={570} len={210} text={t.words} size={104} />
      <Labels items={[[645, 65, t.labels.languageIsland]]} />
      <Cuts at={780} cuts={[[120, { src: 'tt-v42-boss', from: 79.6, lift: BATTLE }], [180, { src: 'tt-v42-boss', from: 83.8, lift: 500 }]]} />
      <Head from={780} len={300} text={t.one} size={92} />
      <End at={1080} props={props} lines={t.end} />
      <Sfx at={90} src="sparkle" />
      <Sfx at={150} src="boom" volume={0.5} />
      <Sfx at={360} src="boom" volume={0.5} />
      <Sfx at={570} src="boom" volume={0.5} />
      <Sfx at={780} src="whoosh" volume={0.5} />
      <Sfx at={910} src="levelup" volume={0.6} />
      <Sfx at={1080} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 43 — "Apa berlaku bila anda masuk EDUVENTURE?", 50 s: from the website into the world. Music: Town Theme (0:00). */
export const T43_FRAMES = 1500
export function T43Enter(props: CampaignProps) {
  const t = TT6.t43
  return (
    <Frame vo={vo('T43')} music="town-theme.mp3" from={0} total={T43_FRAMES} subsUntil={1380}>
      <Cuts at={0} cuts={[[300, { src: 'tt-v43-site', from: 0.3, whip: false, zoom: [1, 1] }]]} />
      <Head from={70} len={100} text={t.enter} size={96} delay={4} />
      <Labels items={[[60, 110, t.labels.site], [200, 90, t.labels.tap]]} />
      <Head from={170} len={130} text={t.begins} size={88} />
      <Cuts at={300} cuts={[[70, { src: 'tt-v43-onboard', from: 3 }], [70, { src: 'tt-v46-creator', from: 25 }], [40, { src: 'tt-v43-enter', from: 0.4 }], [60, { src: 'tt-v43-enter', from: 3, whip: false }]]} />
      <Labels items={[[305, 135, t.labels.setup]]} />
      <Cuts at={540} cuts={[[90, { src: 'tt-v43-look', from: 0.5, whip: false }], [150, { src: 'tt-v43-walk', from: 0.5 }]]} />
      <Head from={540} len={240} text={t.explore} size={100} />
      <Labels items={[[550, 90, t.labels.village], [640, 140, t.labels.move]]} />
      <Cuts at={780} cuts={[[180, { src: 'tt-v43-npc', from: 1.5 }], [180, { src: 'tt-v44-battle-1', from: 1, lift: BATTLE }]]} />
      <Head from={780} len={360} text={t.discover} size={92} />
      <Labels items={[[790, 170, t.labels.elder]]} />
      <Cuts
        at={1140}
        cuts={[
          [60, { src: 'tt-v44-battle-1', from: 12, lift: BATTLE }],
          [60, { src: 'tt-v41-sail', from: 2 }],
          [60, { src: 'tt-v42-maths', from: 3, whip: false }],
          [60, { src: 'tt-v46-island', from: 2, whip: false }],
        ]}
      />
      <Flashes at={[1200, 1260, 1320]} />
      <Head from={1140} len={240} text={t.step} size={88} />
      <End at={1380} props={props} lines={t.end} />
      <Sfx at={100} src="pop" />
      <Sfx at={300} src="whoosh" volume={0.5} />
      <Sfx at={540} src="sparkle" />
      <Sfx at={780} src="pop" />
      <Sfx at={1000} src="correct" volume={0.6} />
      <Sfx at={1140} src="whoosh" volume={0.5} />
      <Sfx at={1380} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 44 — "Tingkatkan ilmu anda", 35 s: one battle, the answer, the reward, a level-up. Music: Plains Stage (0:15). */
export const T44_FRAMES = 1050
const LEVEL_WIN = 15 // tt-v44-levelup: the "Menang!" scene 15–17.9 s, then the panel with XP, gold and "Naik tahap!" to 21.6 s
export function T44LevelUp(props: CampaignProps) {
  const t = TT6.t44
  return (
    <Frame vo={vo('T44')} music="plains-stage.ogg" from={15} total={T44_FRAMES} subsUntil={950}>
      <Cuts at={0} cuts={[[150, { src: 'tt-v44-levelup', from: 0, whip: false, zoom: [1.06, 1] }]]} />
      <Head from={0} len={150} text={t.challenge} size={88} delay={4} />
      <Sequence from={150} durationInFrames={210}>
        <Hold clip={{ src: 'tt-v44-levelup', from: 7.5, lift: BATTLE }} len={210} push={0.04} />
      </Sequence>
      <Sequence from={180} durationInFrames={150}>
        <Countdown from={5} x={540} y={640} size={150} />
      </Sequence>
      <Head from={150} len={210} text={t.right} size={92} />
      <Labels items={[[160, 190, t.labels.read]]} />
      {/* her typed answer, "Betul" at 9 s (frame ~402); then straight to the win at 15 s, skipping the second question */}
      <Cuts at={360} cuts={[[120, { src: 'tt-v44-levelup', from: 7.6, lift: BATTLE, whip: false, zoom: [1.04, 1.04] }], [87, { src: 'tt-v44-levelup', from: LEVEL_WIN, lift: BATTLE }], [108, { src: 'tt-v44-levelup', from: LEVEL_WIN + 2.9, lift: 450, whip: false }]]} />
      <Head from={360} len={120} text={t.win} size={96} />
      <Labels items={[[570, 60, t.labels.reward], [630, 45, t.labels.level]]} />
      <Head from={600} len={240} text={t.grow} size={88} />
      <Cuts at={675} cuts={[[165, { src: 'tt-v46-orbit', from: 1, whip: false }], [110, { src: 'tt-v50-horizon', from: 1, rate: 0.8 }]]} />
      <End at={950} props={props} lines={t.end} />
      <Sfx at={10} src="boom" volume={0.5} />
      <Sfx at={150} src="bell" volume={0.5} />
      <Sfx at={400} src="correct" volume={0.7} />
      <Sfx at={570} src="coins" />
      <Sfx at={630} src="levelup" volume={0.7} />
      <Sfx at={950} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 45 — "Belajar sambil bermain", 40 s: the drawn study desk, its page opening into the game. Music: Apple Cider (0:00). */
export const T45_FRAMES = 1200
export function T45PlayToLearn(props: CampaignProps) {
  const t = TT6.t45
  return (
    <Frame vo={vo('T45')} music="apple-cider.mp3" from={0} total={T45_FRAMES} subsUntil={1080}>
      <Sequence durationInFrames={450}>
        <StudyDesk src="tt-v41-aerial" from={2} open={330} />
      </Sequence>
      <Sequence durationInFrames={250}>
        <Dim to={0.3} frames={1} />
      </Sequence>
      <Head from={0} len={240} text={t.repeat} size={84} delay={6} />
      <Head from={240} len={210} text={t.what} size={84} />
      <Cuts at={450} cuts={[[120, { src: 'tt-v43-walk', from: 1 }], [130, { src: 'tt-v44-battle-2', from: 2, lift: BATTLE }], [110, { src: 'tt-v43-npc', from: 4 }]]} />
      <Head from={450} len={360} text={t.play} size={104} />
      <Labels items={[[460, 110, t.labels.walk], [700, 110, t.labels.elder]]} />
      <Cuts at={810} cuts={[[70, { src: 'tt-v42-boss', from: 84, lift: 650 }], [60, { src: 'tt-v42-language', from: 2, whip: false }], [70, { src: 'tt-v44-levelup', from: 18.2, lift: 450 }], [70, { src: 'tt-v41-pull', from: 2, whip: false }]]} />
      <Flashes at={[880, 940, 1010]} />
      <Head from={810} len={270} text={t.fun} size={100} />
      <Labels items={[[815, 65, t.labels.boss], [945, 65, t.labels.level]]} />
      <End at={1080} props={props} lines={t.end} />
      <Sfx at={330} src="sparkle" />
      <Sfx at={360} src="whoosh" volume={0.5} />
      <Sfx at={450} src="pop" />
      <Sfx at={810} src="whoosh" volume={0.5} />
      <Sfx at={950} src="levelup" volume={0.6} />
      <Sfx at={1080} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 46 — "Bina pengembaraan anda sendiri", 40 s: the hero, the creator, her journey and island. Music: Fairy Adventure (1:00). */
export const T46_FRAMES = 1200
export function T46Identity(props: CampaignProps) {
  const t = TT6.t46
  return (
    <Frame vo={vo('T46')} music="fairy-adventure.ogg" from={60} total={T46_FRAMES} subsUntil={1080}>
      <Cuts at={0} cuts={[[180, { src: 'tt-v46-orbit', from: 0, rate: 0.8, whip: false, zoom: [1.08, 1.02] }]]} />
      <Sequence durationInFrames={70}>
        <LightOpen frames={60} />
      </Sequence>
      <Head from={10} len={170} text={t.different} size={96} delay={8} />
      <Cuts at={180} cuts={[[90, { src: 'tt-v46-creator', from: 10, lift: -150 }], [90, { src: 'tt-v46-creator', from: 23.5, lift: -150 }], [90, { src: 'tt-v46-creator', from: 34.5, lift: -150 }]]} />
      <Labels items={[[185, 85, t.labels.hair], [270, 90, t.labels.outfit], [360, 90, t.labels.gear]]} />
      <Cuts at={450} cuts={[[100, { src: 'tt-v43-walk', from: 2 }], [100, { src: 'tt-v41-sail', from: 1 }], [100, { src: 'tt-v42-language', from: 3, whip: false }]]} />
      <Head from={450} len={300} text={t.journey} size={104} />
      <Cuts at={750} cuts={[[120, { src: 'tt-v46-build', from: 1 }], [150, { src: 'tt-v46-island', from: 1, whip: false }]]} />
      <Head from={750} len={270} text={t.world} size={104} />
      <Labels items={[[760, 110, t.labels.build], [880, 140, t.labels.island]]} />
      <Cuts at={1020} cuts={[[60, { src: 'tt-v46-orbit', from: 6, whip: false }]]} />
      <Sequence from={960} durationInFrames={120}>
        <LogoReveal y={1050} width={820} />
      </Sequence>
      <Sequence from={960} durationInFrames={120}>
        <Caption text={t.story} y={560} size={80} plate delay={8} stagger={4} />
      </Sequence>
      <End at={1080} props={props} lines={t.end} />
      <Sfx at={20} src="sparkle" />
      <Sfx at={180} src="pop" />
      <Sfx at={450} src="whoosh" volume={0.5} />
      <Sfx at={760} src="plop" />
      <Sfx at={960} src="gong" volume={0.45} />
      <Sfx at={1080} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 47 — "3 sebab untuk mencuba EDUVENTURE", 35 s, fast. Music: Plains Stage (0:08). */
export const T47_FRAMES = 1050
export function T47ThreeReasons(props: CampaignProps) {
  const t = TT6.t47
  return (
    <Frame vo={vo('T47')} music="plains-stage.ogg" from={8} total={T47_FRAMES} subsUntil={940}>
      <Cuts at={0} cuts={[[30, { src: 'tt-v41-aerial', from: 3 }], [30, { src: 'tt-v44-battle-1', from: 2, lift: BATTLE }], [30, { src: 'tt-v42-boss', from: 84.5 }], [30, { src: 'tt-v41-sail', from: 2 }]]} />
      <Flashes at={[30, 60, 90]} />
      <Head from={0} len={120} text={t.hook} size={84} delay={0} />
      <Cuts at={120} cuts={[[130, { src: 'tt-v43-walk', from: 1 }], [140, { src: 'tt-v41-fly', from: 1, whip: false }]]} />
      <Head from={120} len={270} text={t.reasons[0]} size={92} />
      <Labels items={[[260, 120, t.labels.islands]]} />
      <Cuts at={390} cuts={[[270, { src: 'tt-v44-battle-2', from: 1.5, lift: BATTLE }]]} />
      <Head from={390} len={270} text={t.reasons[1]} size={92} />
      <Labels items={[[520, 90, t.labels.battle]]} />
      <Cuts at={660} cuts={[[39, { src: 'tt-v44-levelup', from: 16.6, lift: BATTLE }], [101, { src: 'tt-v44-levelup', from: 17.9, lift: 450, whip: false }], [140, { src: 'tt-v42-boss', from: 84, lift: 600 }]]} />
      <Head from={660} len={280} text={t.reasons[2]} size={88} />
      <Labels items={[[680, 120, t.labels.level]]} />
      <End at={940} props={props} lines={t.end} />
      {[0, 30, 60, 90].map((f) => (
        <Sfx key={f} at={f} src="tap" volume={0.6} />
      ))}
      {[120, 390, 660].map((f) => (
        <Sfx key={f} at={f} src="pop" />
      ))}
      <Sfx at={540} src="correct" volume={0.6} />
      <Sfx at={700} src="levelup" volume={0.6} />
      <Sfx at={940} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 48 — "Sekilas masa depan EDUVENTURE", 50 s: what's in the game now, then what's planned, each tagged. Music: Town Theme (0:40). */
export const T48_FRAMES = 1500
export function T48Future(props: CampaignProps) {
  const t = TT6.t48
  return (
    <Frame vo={vo('T48')} music="town-theme.mp3" from={40} total={T48_FRAMES} subsUntil={1380}>
      <Cuts at={0} cuts={[[210, { src: 'tt-v41-aerial', from: 0.5, rate: 0.7, whip: false, zoom: [1.1, 1] }]]} />
      <Sequence durationInFrames={80}>
        <LightOpen frames={70} />
      </Sequence>
      <Head from={10} len={200} text={t.what} size={84} delay={8} room />
      <Cuts at={210} cuts={[[150, { src: 'tt-v36-meet', from: 1 }], [150, { src: 'tt-v36-walk', from: 0.9 }]]} />
      <Head from={210} len={300} text={t.together} size={100} room />
      <Labels items={[[230, 270, t.labels.friends]]} />
      <Cuts at={510} cuts={[[150, { src: 'tt-v36-boss', from: 19.5, lift: -80 }], [150, { src: 'tt-v38-duel-a', from: 6, lift: -400 }]]} />
      <Head from={510} len={300} text={t.learn} size={84} room />
      {/* no labels here: on the battle cards they would hide answer options; the tag, voice and subtitle say what it is */}
      <Cuts at={810} cuts={[[75, { src: 'tt-v42-maths', from: 2, whip: false }], [75, { src: 'tt-v42-science', from: 2, whip: false }], [75, { src: 'tt-v42-language', from: 2, whip: false }], [75, { src: 'tt-v42-tech', from: 2, whip: false }]]} />
      <Flashes at={[885, 960, 1035]} />
      <Head from={810} len={300} text={t.subjects} size={92} room />
      <Labels items={[[820, 280, t.labels.open]]} />
      <Status from={0} len={1110} />
      <Cuts at={1110} cuts={[[270, { src: 'tt-v48-explore', from: 9.5, whip: false, zoom: [1, 1] }]]} />
      <Head from={1110} len={270} text={t.vision} size={96} room />
      <Labels items={[[1130, 240, t.labels.planned]]} />
      <Status from={1110} len={270} planned />
      <End at={1380} props={props} lines={t.end} />
      <Sfx at={20} src="sparkle" />
      <Sfx at={210} src="pop" />
      <Sfx at={510} src="boom" volume={0.5} />
      <Sfx at={810} src="whoosh" volume={0.5} />
      <Sfx at={1110} src="bell" volume={0.5} />
      <Sfx at={1380} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 49 — "Boleh anda jawab soalan ini?", 30 s: one real question, a 5-second countdown, the answer. Music: Plains Stage (0:25). */
export const T49_FRAMES = 900
export function T49Quiz(props: CampaignProps) {
  const t = TT6.t49
  return (
    <Frame vo={vo('T49')} music="plains-stage.ogg" from={25} total={T49_FRAMES} subsUntil={810}>
      <Cuts at={0} cuts={[[120, { src: t.clip.src, from: t.clip.held, whip: false, zoom: [1.15, 1.05] }]]} />
      <Sequence durationInFrames={120}>
        <Dim to={0.55} frames={6} />
        <ShowdownTitle top="CABARAN" bottom="EDUVENTURE!" scale={0.7} />
        <Sparkles count={18} seed="t49" color="#ffe28a" />
      </Sequence>
      <Sequence from={120} durationInFrames={460}>
        <Hold clip={{ src: t.clip.src, from: t.clip.held, lift: BATTLE }} len={460} push={0.03} />
        <Dim to={0.6} frames={10} />
      </Sequence>
      {/* question read 133–357, five seconds 360–510, the answer at 515, then the game's own reveal */}
      <Sequence from={120} durationInFrames={460}>
        <QuizCard question={t.question} options={t.options} answer={t.answer} reveal={395} y={640} />
      </Sequence>
      <Head from={120} len={230} text={t.can} size={88} />
      <Labels items={[[130, 220, t.labels.real]]} />
      <Sequence from={360} durationInFrames={150}>
        <Countdown from={5} x={540} y={1380} size={170} />
      </Sequence>
      <Cuts at={580} cuts={[[125, { src: t.clip.src, from: t.clip.answered, lift: 300, whip: false, zoom: [1.03, 1.03] }]]} />
      <Labels items={[[585, 120, t.why]]} y={1300} />
      <Cuts at={705} cuts={[[105, { src: 'tt-v43-walk', from: 2, whip: false }]]} />
      <Head from={705} len={105} text={t.comment} size={88} delay={0} />
      <End at={810} props={props} lines={t.end} />
      <Sfx at={0} src="boom" volume={0.7} />
      <Sfx at={10} src="gong" volume={0.5} />
      <Sfx at={120} src="bell" volume={0.5} />
      {[360, 390, 420, 450, 480].map((f) => (
        <Sfx key={f} at={f} src="tap" volume={0.7} />
      ))}
      <Sfx at={515} src="correct" volume={0.7} />
      <Sfx at={810} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 50 — "EDUVENTURE: filem rasmi jenama", 60 s. Music: Fairy Adventure (1:10). */
export const T50_FRAMES = 1800
export function T50BrandFilm(props: CampaignProps) {
  const t = TT6.t50
  return (
    <Frame vo={vo('T50')} music="fairy-adventure.ogg" from={70} total={T50_FRAMES} subsUntil={1680}>
      <AbsoluteFill style={{ background: '#000' }} />
      <Cuts at={0} cuts={[[240, { src: 'tt-v41-aerial', from: 0, rate: 0.6, whip: false, zoom: [1.25, 1.02] }]]} />
      <Sequence durationInFrames={240}>
        <Sparkles count={26} seed="t50" color="#dff4ff" />
        <ParticleReveal open={50} frames={130} />
      </Sequence>
      <Head from={80} len={160} text={t.changing} size={96} delay={6} />
      <Sequence from={240} durationInFrames={360}>
        <StudyDesk src="tt-v43-look" from={1} open={270} />
      </Sequence>
      <Head from={240} len={300} text={t.more} size={84} />
      <Cuts at={600} cuts={[[120, { src: 'tt-v43-walk', from: 1.5 }], [100, { src: 'tt-v43-npc', from: 4 }], [100, { src: 'tt-v44-battle-3', from: 2, lift: BATTLE }]]} />
      <Head from={540} len={360} text={t.experience} size={100} />
      <Cuts
        at={900}
        cuts={[
          [90, { src: 'tt-v42-battle-maths', from: 2, lift: BATTLE }],
          [90, { src: 'tt-v42-battle-science', from: 2, lift: BATTLE }],
          [90, { src: 'tt-v42-battle-language', from: 2, lift: BATTLE }],
          [90, { src: 'tt-v42-battle-tech', from: 2, lift: BATTLE }],
        ]}
      />
      <Flashes at={[990, 1080, 1170]} />
      <Head from={900} len={360} text={t.subjects} size={96} />
      <Labels items={[[905, 85, t.labels.maths], [995, 85, t.labels.science], [1085, 85, t.labels.language], [1175, 85, t.labels.tech]]} y={1190} />
      <Cuts at={1260} cuts={[[150, { src: 'tt-v50-horizon', from: 0.5, rate: 0.8, whip: false }], [150, { src: 'tt-v41-pull', from: 1, rate: 0.8, whip: false }]]} />
      <Head from={1260} len={300} text={t.mission} size={92} />
      <Cuts at={1560} cuts={[[120, { src: 'tt-v41-fly', from: 4, rate: 0.7, whip: false }]]} />
      <Sequence from={1560} durationInFrames={120}>
        <Sparkles count={30} seed="t50b" color="#fff3c0" />
        <LogoReveal y={1000} width={860} />
        <Caption text={t.tagline} y={560} size={84} plate delay={8} stagger={4} />
      </Sequence>
      <End at={1680} props={props} lines={t.end} />
      <Sfx at={0} src="boom" volume={0.5} />
      <Sfx at={50} src="sparkle" />
      <Sfx at={510} src="sparkle" />
      <Sfx at={540} src="whoosh" volume={0.5} />
      <Sfx at={900} src="bell" volume={0.5} />
      <Sfx at={1260} src="whoosh" volume={0.4} />
      <Sfx at={1560} src="gong" volume={0.5} />
      <Sfx at={1680} src="finale" volume={0.9} />
    </Frame>
  )
}
