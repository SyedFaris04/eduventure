import { Composition, continueRender, delayRender } from 'remotion'
import { campaignProps, DEFAULT_PROPS } from './components/EndCard'
import { MAIN_FRAMES, MainTrailer } from './compositions/MainTrailer'
import { COMMUNITY_FRAMES, CommunityVideo, LEARNING_FRAMES, LearningVideo, RPG_FRAMES, RpgVideo } from './compositions/ShortVideos'
import { FPS, H, W } from './styles/theme'
import { T1_FRAMES, T2_FRAMES, T3_FRAMES, T4_FRAMES, T1Reveal, T2Learning, T3Friends, T4Start } from './compositions/TikTokSeries'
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
    </>
  )
}
