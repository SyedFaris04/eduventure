import { Composition, continueRender, delayRender } from 'remotion'
import { campaignProps, DEFAULT_PROPS } from './components/EndCard'
import { MAIN_FRAMES, MainTrailer } from './compositions/MainTrailer'
import { COMMUNITY_FRAMES, CommunityVideo, LEARNING_FRAMES, LearningVideo, RPG_FRAMES, RpgVideo } from './compositions/ShortVideos'
import { FPS, H, W } from './styles/theme'
import { T1_FRAMES, T2_FRAMES, T3_FRAMES, T4_FRAMES, T1Reveal, T2Learning, T3Friends, T4Start } from './compositions/TikTokSeries'
import { T11_FRAMES, T12_FRAMES, T13_FRAMES, T14_FRAMES, T15_FRAMES, T16_FRAMES, T17_FRAMES, T18_FRAMES, T19_FRAMES, T20_FRAMES, T11Quest, T12Together, T13Duel, T14Identity, T15Rewards, T16Horizon, T17Classroom, T18Daily, T19Community, T20Flagship } from './compositions/TikTokSeries3'
import { T5_FRAMES, T6_FRAMES, T7_FRAMES, T8_FRAMES, T9_FRAMES, T10_FRAMES, T5World, T6Island, T7Anywhere, T8Subjects, T9Progress, T10Behind } from './compositions/TikTokSeries2'

// Wait for the game's fonts (Fredoka, Nunito) before any frame is captured.
const fonts = delayRender('Loading fonts')
Promise.all(['700 100px Fredoka', '600 100px Fredoka', '800 40px Nunito', '700 40px Nunito'].map((f) => document.fonts.load(f)))
  .then(() => continueRender(fonts))
  .catch(() => continueRender(fonts))

const common = { fps: FPS, width: W, height: H, schema: campaignProps, defaultProps: DEFAULT_PROPS }
const BM = { ...DEFAULT_PROPS, lang: 'ms' as const }

export function Root() {
  return (
    <>
      <Composition id="A-MainTrailer" component={MainTrailer} durationInFrames={MAIN_FRAMES} {...common} />
      <Composition id="B-Learning" component={LearningVideo} durationInFrames={LEARNING_FRAMES} {...common} />
      <Composition id="C-RPG" component={RpgVideo} durationInFrames={RPG_FRAMES} {...common} />
      <Composition id="D-Community" component={CommunityVideo} durationInFrames={COMMUNITY_FRAMES} {...common} />
      {/* Bahasa Melayu: Malay captions and the generated Malay voice-over (source/voiceover). */}
      <Composition id="A-MainTrailer-BM" component={MainTrailer} durationInFrames={MAIN_FRAMES} {...common} defaultProps={BM} />
      <Composition id="B-Learning-BM" component={LearningVideo} durationInFrames={LEARNING_FRAMES} {...common} defaultProps={BM} />
      <Composition id="C-RPG-BM" component={RpgVideo} durationInFrames={RPG_FRAMES} {...common} defaultProps={BM} />
      <Composition id="D-Community-BM" component={CommunityVideo} durationInFrames={COMMUNITY_FRAMES} {...common} defaultProps={BM} />
      {/* TikTok series (Dec 2026): Malay voice-over, subtitles and on-screen text; post on days 1, 3, 5 and 7. */}
      <Composition id="T1-Reveal" component={T1Reveal} durationInFrames={T1_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T2-Learning" component={T2Learning} durationInFrames={T2_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T3-Friends" component={T3Friends} durationInFrames={T3_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T4-Start" component={T4Start} durationInFrames={T4_FRAMES} {...common} defaultProps={BM} />
      {/* TikTok videos 5–10 (Dec 2026): Malay voice-over, subtitles, on-screen text and music; days 9 to 19. */}
      <Composition id="T5-World" component={T5World} durationInFrames={T5_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T6-Island" component={T6Island} durationInFrames={T6_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T7-Anywhere" component={T7Anywhere} durationInFrames={T7_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T8-Subjects" component={T8Subjects} durationInFrames={T8_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T9-Progress" component={T9Progress} durationInFrames={T9_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T10-Behind" component={T10Behind} durationInFrames={T10_FRAMES} {...common} defaultProps={BM} />
      {/* TikTok videos 11–20 (Dec 2026): Malay voice-over, subtitles, on-screen text and music. */}
      <Composition id="T11-Quest" component={T11Quest} durationInFrames={T11_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T12-Together" component={T12Together} durationInFrames={T12_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T13-Duel" component={T13Duel} durationInFrames={T13_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T14-Identity" component={T14Identity} durationInFrames={T14_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T15-Rewards" component={T15Rewards} durationInFrames={T15_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T16-Horizon" component={T16Horizon} durationInFrames={T16_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T17-Classroom" component={T17Classroom} durationInFrames={T17_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T18-Daily" component={T18Daily} durationInFrames={T18_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T19-Community" component={T19Community} durationInFrames={T19_FRAMES} {...common} defaultProps={BM} />
      <Composition id="T20-Flagship" component={T20Flagship} durationInFrames={T20_FRAMES} {...common} defaultProps={BM} />
    </>
  )
}
