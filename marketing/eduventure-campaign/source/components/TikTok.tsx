import { useContext } from 'react'
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { prog } from '../animations/timing'
import { BODY, C, DISPLAY, SAFE, W } from '../styles/theme'
import { VoiceCtx } from './EndCard'
import { Sparkles } from './Visuals'

// Pieces for the TikTok series (Dec 2026): Malay subtitles that follow the voice-over, a logo reveal, a fade up
// from black, and numbered "how to start" steps.

/** The bottom edge of the subtitles: just inside the social safe zone, above TikTok's caption and buttons. */
export const SUB_BOTTOM = SAFE.bottom - 20

/**
 * Burnt-in subtitles: the voice line playing now (from VoiceCtx, the same lines the voice-over plays), in a dark
 * rounded box so it reads over any footage. Place it once, at the top level of a video (frames are the video's own).
 */
export function Subtitles() {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const lines = useContext(VoiceCtx)
  const line = lines.find((l) => l.file && frame >= (l.start ?? l.at) && frame < (l.start ?? l.at) + Math.ceil(l.seconds * fps) + 8)
  if (!line) return null
  const t = frame - (line.start ?? line.at)
  const s = spring({ frame: t, fps, config: { damping: 200 }, durationInFrames: 6 })
  return (
    <div style={{ position: 'absolute', left: SAFE.left - 20, width: SAFE.right - SAFE.left + 40, bottom: 1920 - SUB_BOTTOM, display: 'flex', justifyContent: 'center', opacity: s, transform: `translateY(${(1 - s) * 12}px)` }}>
      <div
        style={{
          maxWidth: '100%',
          background: 'rgba(20, 12, 6, 0.78)',
          borderRadius: 22,
          padding: '14px 26px 16px',
          fontFamily: BODY,
          fontWeight: 800,
          fontSize: 44,
          lineHeight: 1.22,
          color: '#fff',
          textAlign: 'center',
          boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
        }}
      >
        {line.text}
      </div>
    </div>
  )
}

/** Darkens the top of the frame, behind a headline, without touching the middle. */
export function TopShade({ to = 0.7, reach = 0.36 }: { to?: number; reach?: number }) {
  return <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(20,12,6,${to}) 0%, rgba(20,12,6,${to * 0.6}) ${reach * 55}%, rgba(20,12,6,0) ${reach * 100}%)` }} />
}

/** The EDUVENTURE logo bursting in over a dark sky with sparkles (the cut-out from the owner's key art). */
export function LogoReveal({ y = 760, width = 900 }: { y?: number; width?: number }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const s = spring({ frame: frame - 3, fps, config: { damping: 9, stiffness: 110 } })
  const glow = prog(frame, 0, 18)
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 42%, #2c4a7a 0%, #141c33 55%, #07080f 100%)' }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% ${(y / 1920) * 100}%, rgba(255,230,150,${0.55 * glow}) 0%, rgba(255,230,150,0) 38%)` }} />
      <Sparkles count={60} seed="logo" color="#ffe9a8" rise={420} />
      <Img
        src={staticFile('logos/eduventure-logo-cutout.png')}
        style={{ position: 'absolute', left: (W - width) / 2, top: y - width * 0.32, width, filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.6))', transform: `scale(${0.3 + s * 0.7}) rotate(${(1 - s) * -10}deg)`, opacity: Math.min(1, s * 1.5) }}
      />
    </AbsoluteFill>
  )
}

/** Numbered steps that pop in one after another (how to start playing). */
export function Steps({ items, y, every = 22, size = 44 }: { items: string[]; y: number; every?: number; size?: number }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  return (
    <div style={{ position: 'absolute', left: SAFE.left, width: SAFE.right - SAFE.left, top: y, display: 'flex', flexDirection: 'column', gap: 18 }}>
      {items.map((text, i) => {
        const s = spring({ frame: frame - i * every, fps, config: { damping: 13, stiffness: 160 } })
        return (
          <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 18, transform: `translateX(${(1 - s) * -80}px)`, opacity: Math.min(1, s * 1.4) }}>
            <div style={{ flex: 'none', width: size * 1.6, height: size * 1.6, borderRadius: 999, background: C.gold, border: `5px solid ${C.ink}`, display: 'grid', placeItems: 'center', fontFamily: DISPLAY, fontWeight: 700, fontSize: size, color: C.ink, boxShadow: `0 6px 0 ${C.woodDark}` }}>{i + 1}</div>
            <div style={{ background: C.cream, border: `5px solid ${C.ink}`, borderRadius: 22, padding: '10px 22px', fontFamily: BODY, fontWeight: 800, fontSize: size, color: C.ink, boxShadow: '0 8px 20px rgba(0,0,0,0.3)' }}>{text}</div>
          </div>
        )
      })}
    </div>
  )
}
