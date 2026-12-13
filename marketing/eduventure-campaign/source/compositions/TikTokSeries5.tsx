import { AbsoluteFill, Sequence } from 'remotion'
import { Caption } from '../components/Caption'
import { Sfx, type CampaignProps, type VoiceLine } from '../components/EndCard'
import { LogoReveal } from '../components/TikTok'
import { BeforeAfter, MonitorFrame } from '../components/TikTok2'
import { LightOpen, SideBySide } from '../components/TikTok3'
import { Countdown, ParticleReveal } from '../components/TikTok4'
import { BigNumber, ShowdownTitle, SubjectBoard } from '../components/TikTok5'
import { Clip, Flash, PhoneFrame, Sparkles } from '../components/Visuals'
import { TT3, TT5 } from '../tiktok/copy'
import VO from '../voiceover/tt5.json'
import { Cuts, End, Frame, Head, Labels, type ClipProps } from './TikTokSeries2'
import { Hold } from './TikTokSeries4'

// TikTok videos 31–40 (Dec 2026, storyboards/tiktok-series-5.md): ten Malay videos with music, on-screen text and a
// Malay voice-over (source/voiceover/tt5.json) that doubles as the subtitles. One hero, Hana, in every gameplay shot
// (source/recording/tt-v31-hana.capture.ts), with her friend Ravi. Other real footage: the live website and the
// 21 Nov 2026 clips as the "before" in video 39. The drawn pieces are the logo, labels, the opening particle, the big
// "5", the quiz board and countdown, the duel title, device frames and flashes.

const vo = (k: keyof typeof VO) => VO[k] as unknown as VoiceLine[]
const BATTLE = 0 // battle cards as recorded: the headline covers only the monster's bars, the options stay clear of the subtitles
const REPORT = -100 // the battle report, under a headline

/** Flashes at each cut of a quick montage. */
const Flashes = ({ at }: { at: number[] }) => (
  <>
    {at.map((f) => (
      <Sequence key={f} from={f} durationInFrames={8}>
        <Flash frames={8} />
      </Sequence>
    ))}
  </>
)

/** VIDEO 31 — "Pilih pengembaraan anda", 38 s. Music: Fairy Adventure (from the start). */
export const T31_FRAMES = 1140
export function T31Choose(props: CampaignProps) {
  const t = TT5.t31
  return (
    <Frame vo={vo('T31')} music="fairy-adventure.ogg" from={0} total={T31_FRAMES} subsUntil={1020}>
      <Cuts at={0} cuts={[[100, { src: 'tt-v31-push', from: 0.2, rate: 0.8, whip: false, zoom: [1, 1.06] }]]} />
      <Sequence durationInFrames={100}>
        <Sparkles count={22} seed="t31" color="#dff4ff" />
        <LightOpen frames={60} />
      </Sequence>
      <Cuts
        at={100}
        cuts={[
          [17, { src: 'tt-v35-battle-2', from: 3.4, lift: BATTLE }],
          [17, { src: 'tt-v31-island', from: 4 }],
          [16, { src: 'tt-v36-meet', from: 4.5 }],
        ]}
      />
      <Flashes at={[100, 117, 134]} />
      <Head from={10} len={140} text={t.hook} size={86} delay={8} />
      <Cuts
        at={150}
        cuts={[
          [80, { src: 'tt-v35-battle-2', from: 1.5, lift: BATTLE }],
          [60, { src: 'tt-v35-battle-2', from: 4.2, lift: BATTLE }],
          [70, { src: 'tt-v35-battle-1', from: 15.1, whip: false }],
        ]}
      />
      <Head from={150} len={210} text={t.learn} size={110} />
      <Labels items={[[160, 130, t.labels.battle]]} />
      <Cuts at={360} cuts={[[110, { src: 'tt-v31-island', from: 0.3 }], [100, { src: 'tt-v34-collect', from: 2.2 }]]} />
      <Head from={360} len={210} text={t.build} size={110} />
      <Labels items={[[370, 200, t.labels.island]]} />
      <Cuts at={570} cuts={[[90, { src: 'tt-v31-walk', from: 0.3 }], [120, { src: 'tt-v36-meet', from: 1.5 }]]} />
      <Head from={570} len={210} text={t.explore} size={110} />
      <Labels items={[[670, 110, t.labels.friend]]} />
      <Cuts
        at={780}
        cuts={[
          [40, { src: 'tt-v35-battle-1', from: 15.4 }],
          [40, { src: 'tt-v34-camp-orbit', from: 1 }],
          [40, { src: 'tt-v36-walk', from: 1 }],
          [120, { src: 'tt-v31-reveal', from: 2.5, whip: false }],
        ]}
      />
      <Flashes at={[780, 820, 860]} />
      <Head from={780} len={240} text={t.one} size={92} />
      <End at={1020} props={props} lines={t.end} />
      <Sfx at={6} src="sparkle" volume={0.6} />
      <Sfx at={100} src="whoosh" volume={0.5} />
      <Sfx at={150} src="pop" />
      <Sfx at={200} src="correct" volume={0.6} />
      <Sfx at={360} src="pop" />
      <Sfx at={430} src="coins" />
      <Sfx at={570} src="pop" />
      <Sfx at={780} src="whoosh" volume={0.5} />
      <Sfx at={900} src="gong" volume={0.45} />
      <Sfx at={1020} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 32 — "5 perkara untuk pengembara baharu", 44 s, numbered tips. Music: Plains Stage. */
export const T32_FRAMES = 1320
export function T32FiveThings(props: CampaignProps) {
  const t = TT5.t32
  const at = [120, 330, 540, 750, 960]
  return (
    <Frame vo={vo('T32')} music="plains-stage.ogg" from={0} total={T32_FRAMES} subsUntil={1200}>
      <Cuts at={0} cuts={[[120, { src: 'tt-v31-push', from: 2.8, whip: false, zoom: [1.05, 1.3] }]]} />
      <Head from={0} len={60} text={t.hook} size={104} delay={0} />
      <Head from={60} len={60} text={t.know} size={96} delay={0} />
      <Sequence from={30} durationInFrames={90}>
        <BigNumber n="5" y={1010} />
      </Sequence>
      <Cuts at={at[0]} cuts={[[100, { src: 'tt-v31-walk', from: 0.2 }], [110, { src: 'tt-v33-leaves', from: 0.5 }]]} />
      <Cuts at={at[1]} cuts={[[110, { src: 'tt-v35-battle-2', from: 1.4, lift: BATTLE }], [100, { src: 'tt-v35-battle-2', from: 6.1, lift: BATTLE }]]} />
      <Cuts at={at[2]} cuts={[[90, { src: 'tt-v31-island', from: 0.5 }], [120, { src: 'tt-v34-collect', from: 0.8 }]]} />
      <Cuts at={at[3]} cuts={[[100, { src: 'tt-v35-battle-1', from: 18.0, lift: REPORT }], [110, { src: 'tt-v32-journal', from: 0.5, lift: JOURNAL }]]} />
      <Cuts at={at[4]} cuts={[[80, { src: 'tt-v36-accept', from: 0.8, zoom: [1, 1], lift: FRIEND }], [100, { src: 'tt-v36-meet', from: 2 }]]} />
      <Sequence from={at[4]} durationInFrames={80}>
        <HideCodes />
      </Sequence>
      {at.map((f, i) => (
        <Head key={f} from={f} len={i === 4 ? 180 : 210} text={t.tips[i]} size={92} />
      ))}
      <Labels
        items={[
          [130, 190, t.labels.walk],
          [340, 190, t.labels.battle],
          [640, 110, t.labels.collect],
          [850, 110, t.labels.journal],
          [970, 160, t.labels.friends],
        ]}
      />
      <Cuts at={1140} cuts={[[60, { src: 'tt-v31-reveal', from: 0.5, whip: false }]]} />
      <Head from={1140} len={60} text={t.ready} size={100} delay={0} />
      <End at={1200} props={props} lines={t.end} />
      <Sfx at={30} src="boom" volume={0.6} />
      {at.map((f) => (
        <Sfx key={f} at={f} src="pop" />
      ))}
      <Sfx at={372} src="correct" volume={0.6} />
      <Sfx at={680} src="coins" />
      <Sfx at={760} src="levelup" volume={0.6} />
      <Sfx at={1140} src="sparkle" />
      <Sfx at={1200} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 33 — "Lihat dunia menjadi hidup", 33 s, few words: the world, its details, real weather. Music: Apple Cider. */
export const T33_FRAMES = 990
export function T33Alive(props: CampaignProps) {
  const t = TT5.t33
  return (
    <Frame vo={vo('T33')} music="apple-cider.mp3" from={0} total={T33_FRAMES} subsUntil={870}>
      <Cuts at={0} cuts={[[180, { src: 'tt-v33-clear', from: 0, rate: 0.75, whip: false, zoom: [1, 1.06] }]]} />
      <Sequence durationInFrames={90}>
        <LightOpen frames={70} />
      </Sequence>
      <Head from={30} len={150} text={t.life} size={96} delay={20} />
      <Cuts at={180} cuts={[[110, { src: 'tt-v37-butterflies', from: 0.5, rate: 0.8, whip: false }], [100, { src: 'tt-v33-leaves', from: 0.5, whip: false }]]} />
      <Head from={180} len={210} text={t.detail} size={100} />
      {/* The same place and the same camera move, clear then rain: a straight match cut half-way through the move. */}
      <Cuts at={390} cuts={[[110, { src: 'tt-v37-clear', from: 0, rate: 0.6, whip: false, zoom: [1, 1] }], [130, { src: 'tt-v37-rain', from: 2.2, rate: 0.6, whip: false, zoom: [1, 1] }]]} />
      <Head from={390} len={240} text={t.weather} size={100} />
      <Labels items={[[500, 130, t.labels.rain]]} />
      <Cuts at={630} cuts={[[120, { src: 'tt-v31-walk', from: 0.3 }], [120, { src: 'tt-v31-reveal', from: 3, whip: false }]]} />
      <Head from={630} len={240} text={t.come} size={100} />
      <End at={870} props={props} lines={t.end} />
      <Sfx at={20} src="sparkle" volume={0.5} />
      <Sfx at={180} src="whoosh" volume={0.4} />
      <Sfx at={500} src="rain" volume={0.7} />
      <Sfx at={870} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 34 — "Dari pulau kosong ke kerajaan anda", 38 s: one island, in the order it was built. Music: Town Theme. */
export const T34_FRAMES = 1140
export function T34Island(props: CampaignProps) {
  const t = TT5.t34
  const stills = ['tt-v34-s0', 'tt-v34-s1', 'tt-v34-s2', 'tt-v34-s3']
  return (
    <Frame vo={vo('T34')} music="town-theme.mp3" from={0} total={T34_FRAMES} subsUntil={1020}>
      <Cuts at={0} cuts={[[180, { src: 'tt-v34-s0', from: 0, rate: 0.75, whip: false, zoom: [1, 1.06] }]]} />
      <Head from={10} len={170} text={t.start} size={80} delay={6} />
      <Labels items={[[30, 150, t.labels.empty]]} />
      <Cuts at={180} cuts={[[120, { src: 'tt-v34-build-1', from: 0.6, rate: 1.5 }], [90, { src: 'tt-v34-camp', from: 2.4 }]]} />
      <Head from={180} len={210} text={t.small} size={110} />
      <Labels items={[[190, 110, t.labels.pondok], [300, 90, t.labels.camp]]} />
      {/* Level 2 adds only one log to the camp's pile, so the upgrade is shown as the game reports it: 6 → 8 wood an hour. */}
      <Cuts at={390} cuts={[[90, { src: 'tt-v34-collect', from: 2.0 }], [110, { src: 'tt-v34-upgrade', from: 2.3 }], [40, { src: 'tt-v34-camp-orbit', from: 4, whip: false }]]} />
      <Head from={390} len={240} text={t.improve} size={110} />
      <Labels items={[[400, 80, t.labels.collect], [490, 100, t.labels.upgrade]]} />
      {stills.map((s, i) => (
        <Cuts key={s} at={630 + i * 60} cuts={[[60, { src: s, from: 0.5, whip: false, zoom: [1, 1.02], lift: -300 }]]} />
      ))}
      <Flashes at={[630, 690, 750, 810]} />
      <Labels items={t.labels.stages.map((s, i) => [630 + i * 60, 60, s] as [number, number, string])} />
      <Head from={630} len={240} text={t.step} size={92} />
      <Cuts at={870} cuts={[[150, { src: 'tt-v34-final', from: 0, rate: 0.9, whip: false, zoom: [1, 1] }]]} />
      <Head from={870} len={150} text={t.yours} size={100} />
      <End at={1020} props={props} lines={t.end} />
      <Sfx at={180} src="pop" />
      <Sfx at={330} src="plop" />
      <Sfx at={440} src="coins" />
      <Sfx at={513} src="levelup" volume={0.5} />
      {[630, 690, 750, 810].map((f) => (
        <Sfx key={f} at={f} src="tap" volume={0.7} />
      ))}
      <Sfx at={870} src="sparkle" />
      <Sfx at={1020} src="finale" volume={0.9} />
    </Frame>
  )
}

/** mark: frames into the reveal clip when the game shows "Betul!" (read off the recordings). */
type Round = { hold: ClipProps; reveal: ClipProps; mark: number; answer: string; why: string }
/** Video 35's quiz: four real questions from Hana's battles (lsec-math-050, lsec-sci-004, lsec-lang-002, lsec-sci-018).
 * Each is held unanswered with a 3-second countdown, then the clip plays on as she answers and the game marks it.
 * Round 4 is a bonus science question: general knowledge is not offered to a lower-secondary player, so it isn't filmed. */
const ROUNDS: Round[] = [
  { hold: { src: 'tt-v35-battle-1', from: 7.2, lift: BATTLE }, reveal: { src: 'tt-v35-battle-1', from: 7.8, lift: BATTLE }, mark: 26, answer: 'JAWAPAN: SALAH', why: '−5 LEBIH KECIL DARIPADA −2' },
  { hold: { src: 'tt-v35-battle-5', from: 13.4, lift: BATTLE }, reveal: { src: 'tt-v35-battle-5', from: 13.8, lift: BATTLE }, mark: 22, answer: 'JAWAPAN: B · OKSIGEN', why: 'TUMBUHAN MEMBEBASKAN OKSIGEN' },
  { hold: { src: 'tt-v35-battle-2', from: 13.1, lift: BATTLE }, reveal: { src: 'tt-v35-battle-2', from: 13.4, lift: BATTLE }, mark: 18, answer: 'JAWAPAN: C · BIGGER', why: 'BIG → BIGGER (PERBANDINGAN)' },
  { hold: { src: 'tt-v35-battle-4', from: 2.2, lift: BATTLE }, reveal: { src: 'tt-v35-battle-4', from: 2.45, lift: BATTLE }, mark: 48, answer: 'JAWAPAN: 12 V', why: 'V = I × R = 2 × 6' },
]

/** VIDEO 35 — "Subjek apa yang anda paling hebat?", 38 s: four rounds, real questions. Music: Plains Stage (from 0:18; the track is 57.6 s). */
export const T35_FRAMES = 1140
export function T35Subjects(props: CampaignProps) {
  const t = TT5.t35
  return (
    <Frame vo={vo('T35')} music="plains-stage.ogg" from={18} total={T35_FRAMES} subsUntil={1020}>
      <Cuts at={0} cuts={[[150, { src: 'tt-v31-walk', from: 1, whip: false }]]} />
      <Sequence durationInFrames={150}>
        <SubjectBoard subjects={t.subjects} start={30} every={12} />
      </Sequence>
      <Head from={0} len={150} text={t.hook} size={88} delay={4} />
      {ROUNDS.map((r, i) => {
        const at = 150 + i * 200
        return (
          <Sequence key={i} from={at} durationInFrames={200}>
            <Sequence durationInFrames={110}>
              <Hold clip={r.hold} len={110} push={0.03} />
            </Sequence>
            <Sequence from={15} durationInFrames={90}>
              <Countdown from={3} x={540} y={640} size={170} />
            </Sequence>
            <Cuts at={110} cuts={[[90, { ...r.reveal, whip: false, zoom: [1.03, 1.03] }]]} />
            <Head from={0} len={200} text={t.rounds[i]} size={92} delay={0} />
            <Labels items={[[110 + r.mark, 90 - r.mark, r.answer]]} y={1170} />
            <Labels items={[[116 + r.mark, 84 - r.mark, r.why]]} />
          </Sequence>
        )
      })}
      <Labels items={[[60, 90, t.labels.real]]} />
      <Cuts at={950} cuts={[[70, { src: 'tt-v35-battle-1', from: 15.4, whip: false }]]} />
      <Head from={950} len={70} text={t.which} size={96} delay={0} />
      <Labels items={[[955, 65, t.labels.comment]]} />
      <End at={1020} props={props} lines={t.end} />
      <Sfx at={0} src="boom" volume={0.6} />
      {[30, 42, 54, 66].map((f) => (
        <Sfx key={f} at={f} src="pop" volume={0.6} />
      ))}
      {ROUNDS.map((r, i) => (
        <Sequence key={i} from={150 + i * 200}>
          <Sfx at={0} src="bell" volume={0.5} />
          {[15, 45, 75].map((f) => (
            <Sfx key={f} at={f} src="tap" volume={0.7} />
          ))}
          <Sfx at={110 + r.mark} src="correct" volume={0.7} />
        </Sequence>
      ))}
      <Sfx at={1020} src="finale" volume={0.9} />
    </Frame>
  )
}

const FRIEND = -250 // the friends screen sits at the top of the recording: lowered under the headline, its list clear of the subtitles
const ARENA = -470 // the arena page, and the friends screen under video 36's three-line headline
const DUEL = -400 // the duel screen too
const JOURNAL = -350 // and the journal

/** Blurs the friend codes on the friends screen (recording pixels, moved by the clip's lift). The codes are the test
 * accounts', but no code is ever shown readable. `typed` covers the code typed into the "Kod kawan" box instead. */
function HideCodes({ typed = false, lift = FRIEND }: { typed?: boolean; lift?: number }) {
  const box = (left: number, top: number, width: number, height: number) => (
    <div style={{ position: 'absolute', left, top: top - lift, width, height, borderRadius: 14, backdropFilter: 'blur(16px)', background: 'rgba(250,240,220,0.4)' }} />
  )
  return (
    <AbsoluteFill>
      {typed ? box(70, 530, 220, 60) : box(45, 240, 340, 85)}
    </AbsoluteFill>
  )
}

/** VIDEO 36 — "Bawa kawan anda dalam pengembaraan", 37 s. Music: Apple Cider (from 0:30). */
export const T36_FRAMES = 1110
export function T36Friends(props: CampaignProps) {
  const t = TT5.t36
  return (
    <Frame vo={vo('T36')} music="apple-cider.mp3" from={30} total={T36_FRAMES} subsUntil={990}>
      <Cuts at={0} cuts={[[180, { src: 'tt-v40-horizon', from: 0.3, rate: 0.8, whip: false, zoom: [1, 1.04] }]]} />
      <Head from={10} len={170} text={t.alone} size={84} delay={8} />
      <Cuts
        at={180}
        cuts={[
          [60, { src: 'tt-v36-code', from: 0.5, zoom: [1, 1], lift: ARENA }],
          [90, { src: 'tt-v36-add', from: 0.6, zoom: [1, 1], lift: ARENA }],
          [60, { src: 'tt-v36-accept', from: 1.0, zoom: [1, 1], lift: ARENA }],
        ]}
      />
      <Sequence from={180} durationInFrames={210}>
        <HideCodes lift={ARENA} />
      </Sequence>
      <Sequence from={240} durationInFrames={90}>
        <HideCodes typed lift={ARENA} />
      </Sequence>
      <Head from={180} len={210} text={t.why} size={96} />
      <Labels items={[[185, 55, t.labels.code], [240, 90, t.labels.add], [330, 60, t.labels.accept]]} />
      <Cuts at={390} cuts={[[120, { src: 'tt-v36-meet', from: 1 }], [120, { src: 'tt-v36-walk', from: 1.5 }]]} />
      <Head from={390} len={240} text={t.invite} size={110} />
      <Cuts at={630} cuts={[[80, { src: 'tt-v36-boss', from: 0.3 }], [80, { src: 'tt-v36-boss', from: 19.5, lift: -80 }], [80, { src: 'tt-v36-boss', from: 71.5 }]]} />
      <Head from={630} len={240} text={t.fun} size={92} />
      <Labels items={[[640, 220, t.labels.boss]]} />
      <Cuts at={870} cuts={[[120, { src: 'tt-v36-meet', from: 4.5, whip: false }]]} />
      <Head from={870} len={120} text={t.tag} size={96} />
      <End at={990} props={props} lines={t.end} />
      <Sfx at={180} src="whoosh" volume={0.5} />
      <Sfx at={340} src="correct" volume={0.6} />
      <Sfx at={390} src="pop" />
      <Sfx at={630} src="boom" volume={0.5} />
      <Sfx at={870} src="sparkle" />
      <Sfx at={990} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 37 — "Butiran yang mungkin anda terlepas", 37 s. Music: Fairy Adventure (from 0:40). */
export const T37_FRAMES = 1110
export function T37Details(props: CampaignProps) {
  const t = TT5.t37
  return (
    <Frame vo={vo('T37')} music="fairy-adventure.ogg" from={40} total={T37_FRAMES} subsUntil={990}>
      <Cuts at={0} cuts={[[60, { src: 'tt-v37-butterflies', from: 1, whip: false, zoom: [1, 1.35] }]]} />
      <Sequence from={60} durationInFrames={60}>
        <Hold clip={{ src: 'tt-v37-butterflies', from: 3, zoom: [1.35, 1.35] }} len={60} push={0.02} />
      </Sequence>
      <Sequence from={60} durationInFrames={8}>
        <Flash frames={8} />
      </Sequence>
      <Head from={0} len={120} text={t.hook} size={100} delay={0} />
      <Cuts at={120} cuts={[[90, { src: 'tt-v37-butterflies', from: 2, rate: 0.8, whip: false }], [90, { src: 'tt-v33-leaves', from: 1, whip: false }]]} />
      <Head from={120} len={180} text={t.details[0]} size={88} />
      <Labels items={[[130, 80, t.labels.butterflies], [210, 90, t.labels.leaves]]} y={1150} />
      <Cuts
        at={300}
        cuts={[
          [60, { src: 'tt-v37-walk', from: 0.3, rate: 0.6, whip: false }],
          [60, { src: 'tt-v37-emote', from: 0.6 }],
          [60, { src: 'tt-v35-battle-1', from: 15.2, rate: 0.6, whip: false }],
        ]}
      />
      <Head from={300} len={180} text={t.details[1]} size={88} />
      <Labels items={[[360, 60, t.labels.emotes], [420, 60, t.labels.defeat]]} />
      <Cuts at={480} cuts={[[90, { src: 'tt-v37-clear', from: 0, rate: 0.6, whip: false, zoom: [1, 1] }], [90, { src: 'tt-v37-rain', from: 1.8, rate: 0.6, whip: false, zoom: [1, 1] }]]} />
      <Head from={480} len={180} text={t.details[2]} size={88} />
      <Labels items={[[570, 90, t.labels.rain]]} />
      <Cuts
        at={660}
        cuts={[
          [70, { src: 'tt-v34-collect', from: 2.4 }],
          [70, { src: 'tt-v34-upgrade', from: 2.2 }],
          [70, { src: 'tt-v35-battle-6', from: 14.4, lift: 150 }],
        ]}
      />
      <Head from={660} len={210} text={t.details[3]} size={88} />
      <Labels items={[[665, 65, t.labels.collect], [735, 65, t.labels.upgrade], [805, 65, t.labels.why]]} />
      <Cuts
        at={870}
        cuts={[
          [30, { src: 'tt-v37-butterflies', from: 4 }],
          [30, { src: 'tt-v37-emote', from: 3 }],
          [30, { src: 'tt-v37-rain', from: 4 }],
          [30, { src: 'tt-v34-after', from: 1 }],
        ]}
      />
      <Flashes at={[870, 900, 930, 960]} />
      <Head from={870} len={120} text={t.small} size={92} />
      <End at={990} props={props} lines={t.end} />
      <Sfx at={60} src="boom" volume={0.6} />
      <Sfx at={120} src="sparkle" />
      <Sfx at={300} src="whoosh" volume={0.5} />
      <Sfx at={430} src="levelup" volume={0.5} />
      <Sfx at={480} src="whoosh" volume={0.5} />
      <Sfx at={570} src="rain" volume={0.6} />
      <Sfx at={680} src="coins" />
      <Sfx at={750} src="levelup" volume={0.5} />
      <Sfx at={820} src="hit" volume={0.5} />
      <Sfx at={990} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 38 — "Pertarungan ilmu", 40 s: a friend duel, presented like a match. Music: Plains Stage (from 0:15; the track is 57.6 s). */
export const T38_FRAMES = 1200
export function T38Showdown(props: CampaignProps) {
  const t = TT5.t38
  return (
    <Frame vo={vo('T38')} music="plains-stage.ogg" from={15} total={T38_FRAMES} subsUntil={1080}>
      <Cuts at={0} cuts={[[180, { src: 'tt-v38-duel-a', from: 10, whip: false, zoom: [1.15, 1.05] }]]} />
      <Sequence durationInFrames={180}>
        <ShowdownTitle top="PERTARUNGAN" bottom="ILMU" />
        <Sparkles count={20} seed="t38" color="#ffe28a" />
      </Sequence>
      <Sequence from={180} durationInFrames={210}>
        <SideBySide left={{ src: 'tt-v38-duel-a', from: 2 }} right={{ src: 'tt-v38-duel-b', from: 2 }} names={t.names} show={0.62} />
      </Sequence>
      <Head from={180} len={210} text={t.two} size={96} />
      <Labels items={[[200, 180, t.labels.duel]]} />
      <Cuts
        at={390}
        cuts={[
          [45, { src: 'tt-v38-duel-a', from: 6, lift: DUEL }],
          [45, { src: 'tt-v38-duel-b', from: 9, lift: DUEL }],
          [45, { src: 'tt-v38-duel-a', from: 14, lift: DUEL }],
          [45, { src: 'tt-v38-duel-b', from: 18, lift: DUEL }],
          [45, { src: 'tt-v38-duel-a', from: 22, lift: DUEL }],
          [45, { src: 'tt-v38-duel-b', from: 24.5, lift: DUEL }],
        ]}
      />
      <Head from={390} len={270} text={t.every} size={100} />
      <Cuts at={660} cuts={[[120, { src: 'tt-v38-duel-a', from: 24.8, lift: DUEL }], [120, { src: 'tt-v38-duel-b', from: 27.5, lift: DUEL }]]} />
      <Head from={660} len={240} text={t.top} size={92} />
      <Cuts at={900} cuts={[[180, { src: 'tt-v38-arena', from: 0, rate: 0.9, lift: ARENA }]]} />
      <Head from={900} len={180} text={t.test} size={88} />
      <Labels items={[[910, 170, t.labels.arena]]} />
      <End at={1080} props={props} lines={t.end} />
      <Sfx at={6} src="boom" volume={0.7} />
      <Sfx at={20} src="gong" volume={0.5} />
      <Sfx at={180} src="whoosh" volume={0.5} />
      {[390, 435, 480, 525, 570, 615].map((f) => (
        <Sfx key={f} at={f} src="hit" volume={0.4} />
      ))}
      <Sfx at={729} src="finale" volume={0.6} />
      <Sfx at={900} src="pop" />
      <Sfx at={1080} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 39 — "Jemputan komuniti EDUVENTURE", 38 s: try it, and say what to make better. Music: Town Theme (0:30). */
export const T39_FRAMES = 1140
export function T39Community(props: CampaignProps) {
  const t = TT5.t39
  return (
    <Frame vo={vo('T39')} music="town-theme.mp3" from={30} total={T39_FRAMES} subsUntil={1020}>
      <Cuts at={0} cuts={[[180, { src: 'tt-v40-horizon', from: 0, rate: 0.8, whip: false, zoom: [1, 1.04] }]]} />
      <Sequence durationInFrames={80}>
        <LightOpen frames={70} />
      </Sequence>
      <Head from={10} len={170} text={t.building} size={88} delay={10} />
      <Cuts
        at={180}
        cuts={[
          [80, { src: 'tt-v31-walk', from: 1 }],
          [80, { src: 'tt-v35-battle-2', from: 1.6, lift: BATTLE }],
          [80, { src: 'tt-v35-battle-2', from: 18, lift: REPORT }],
        ]}
      />
      <Head from={180} len={240} text={t.where} size={84} />
      <Cuts at={420} cuts={[[90, { src: 'tt-v36-meet', from: 2 }], [70, { src: 'tt-v36-accept', from: 1.2, zoom: [1, 1], lift: FRIEND }], [80, { src: 'tt-v36-boss', from: 0.5 }]]} />
      <Sequence from={510} durationInFrames={70}>
        <HideCodes />
      </Sequence>
      <Head from={420} len={240} text={t.for} size={96} />
      <Sequence from={660} durationInFrames={210}>
        <BeforeAfter before={{ src: 'game-battle-1', from: 2 }} after={{ src: 'tt-v35-battle-1', from: 1 }} labels={t.ba} sweep={[30, 120]} />
      </Sequence>
      <Head from={660} len={210} text={t.update} size={84} />
      <Cuts at={870} cuts={[[70, { src: 'tt-site-play', from: 0.2, whip: false }], [80, { src: 'tt-v39-feedback', from: 2.2, lift: -120 }]]} />
      <Head from={870} len={150} text={t.join} size={84} />
      <Labels items={[[680, 95, t.labels.status[0]], [775, 95, t.labels.status[1]], [945, 75, t.labels.feedback]]} />
      <End at={1020} props={props} lines={t.end} />
      <Sfx at={20} src="sparkle" volume={0.5} />
      <Sfx at={180} src="whoosh" volume={0.5} />
      <Sfx at={290} src="correct" volume={0.6} />
      <Sfx at={420} src="pop" />
      <Sfx at={690} src="whoosh" volume={0.5} />
      <Sfx at={870} src="pop" />
      <Sfx at={1020} src="finale" volume={0.9} />
    </Frame>
  )
}

/** VIDEO 40 — "Era baharu permainan pendidikan", 45 s, the brand film. Music: Fairy Adventure (from 1:40). */
export const T40_FRAMES = 1350
export function T40NewEra(props: CampaignProps) {
  const t = TT5.t40
  return (
    <Frame vo={vo('T40')} music="fairy-adventure.ogg" from={100} total={T40_FRAMES} subsUntil={1260}>
      <Cuts at={0} cuts={[[180, { src: 'tt-v33-clear', from: 0, rate: 0.7, whip: false, zoom: [1.25, 1.02] }]]} />
      <Sequence durationInFrames={180}>
        <Sparkles count={26} seed="t40" color="#dff4ff" />
        <ParticleReveal open={28} frames={100} />
      </Sequence>
      <Head from={70} len={110} text={t.what} size={84} delay={6} />
      <Cuts at={180} cuts={[[90, { src: 'tt-v31-walk', from: 0.5 }], [80, { src: 'tt-v37-rain', from: 1, whip: false }]]} />
      <Head from={180} len={170} text={t.explore} size={96} />
      <Cuts
        at={350}
        cuts={[
          [50, { src: 'tt-v35-battle-1', from: 7.6, lift: BATTLE }],
          [50, { src: 'tt-v35-battle-5', from: 13.5, lift: BATTLE }],
          [50, { src: 'tt-v35-battle-2', from: 13.3, lift: BATTLE }],
          [50, { src: 'tt-v35-battle-4', from: 2.4, lift: BATTLE }],
        ]}
      />
      <Head from={350} len={200} text={t.learn} size={96} />
      <Cuts at={550} cuts={[[70, { src: 'tt-v35-battle-1', from: 18.2, lift: REPORT }], [60, { src: 'tt-v32-journal', from: 1, lift: JOURNAL }], [70, { src: 'tt-v34-final', from: 3, whip: false }]]} />
      <Head from={550} len={200} text={t.build} size={110} />
      <Cuts at={750} cuts={[[70, { src: 'tt-v36-meet', from: 3 }], [70, { src: 'tt-v36-boss', from: 30 }], [70, { src: 'tt-v38-duel-a', from: 20, lift: DUEL }]]} />
      <Head from={750} len={210} text={t.connect} size={92} />
      <Sequence from={960} durationInFrames={75}>
        <MonitorFrame src="tt-v40-desktop" from={0.5} />
      </Sequence>
      <Sequence from={1035} durationInFrames={75}>
        <PhoneFrame src="tt-v40-phone" from={0.8} />
      </Sequence>
      <Head from={960} len={150} text={t.way} size={88} />
      <Labels items={[[960, 75, t.labels.desktop], [1035, 75, t.labels.phone]]} />
      <Cuts at={1110} cuts={[[150, { src: 'tt-v40-horizon', from: 1, rate: 0.8, whip: false }]]} />
      <Sequence from={1110} durationInFrames={150}>
        <Sparkles count={30} seed="t40b" color="#fff3c0" />
      </Sequence>
      <Sequence from={1150} durationInFrames={110}>
        <LogoReveal y={1000} width={860} />
      </Sequence>
      <Sequence from={1150} durationInFrames={110}>
        <Caption text={TT3.tagline} y={560} size={80} plate delay={8} stagger={4} />
      </Sequence>
      <End at={1260} props={props} lines={t.end} />
      <Sfx at={0} src="boom" volume={0.6} />
      <Sfx at={30} src="sparkle" />
      <Sfx at={180} src="whoosh" volume={0.5} />
      <Sfx at={260} src="rain" volume={0.4} />
      <Sfx at={350} src="bell" volume={0.5} />
      <Sfx at={550} src="levelup" volume={0.6} />
      <Sfx at={750} src="pop" />
      <Sfx at={960} src="pop" />
      <Sfx at={1035} src="pop" />
      <Sfx at={1150} src="gong" volume={0.5} />
      <Sfx at={1260} src="finale" volume={0.9} />
    </Frame>
  )
}
