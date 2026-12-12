import type { CSSProperties, ReactNode } from 'react'
import { AbsoluteFill, interpolate, OffthreadVideo, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { BODY, C, DISPLAY, H, W } from '../styles/theme'

// Pieces for TikTok videos 21–30: a glowing particle the world opens out of, a screen that zooms to fill the frame,
// the project's real roadmap, code and test output on drawn panels, a countdown, the "myth" card, a page that turns
// into the game, two devices at once, and a fade to black. Drawn effects around real recordings, never game footage.

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const ease = (t: number) => t * t * (3 - 2 * t)
const rec = (src: string, from: number, rate: number, style: CSSProperties) => (
  <OffthreadVideo src={staticFile(`recordings/${src}.mp4`)} startFrom={Math.round(from * 30)} playbackRate={rate} muted style={style} />
)

/** Black with one glowing particle; from `open` the light widens and the shot underneath comes through. */
export function ParticleReveal({ open = 30, frames = 100 }: { open?: number; frames?: number }) {
  const frame = useCurrentFrame()
  if (frame > frames + 2) return null
  const pulse = 1 + Math.sin(frame / 4) * 0.12
  const r = interpolate(frame, [open, frames], [0, 150], { ...clamp, easing: ease })
  const orb = interpolate(frame, [0, 8, open, open + 30], [0, 1, 1, 0], clamp)
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 46%, transparent ${r * 0.8}%, rgba(190,230,255,${0.35 * orb + 0.1}) ${r * 0.8 + 3}%, #02040a ${r * 0.8 + 14}%)` }} />
      <div style={{ position: 'absolute', left: W / 2 - 18, top: H * 0.46 - 18, width: 36, height: 36, borderRadius: 999, background: '#ffffff', opacity: orb, transform: `scale(${pulse * (1 + r / 40)})`, boxShadow: '0 0 60px 30px rgba(170,225,255,0.9), 0 0 160px 80px rgba(120,180,255,0.45)' }} />
      {Array.from({ length: 14 }, (_, i) => {
        const a = random(`pr${i}`) * Math.PI * 2
        const d = 40 + ((frame * (1 + random(`ps${i}`)) + random(`pd${i}`) * 200) % 220)
        return <div key={i} style={{ position: 'absolute', left: W / 2 + Math.cos(a) * d, top: H * 0.46 + Math.sin(a) * d, width: 8, height: 8, borderRadius: 999, background: '#dff4ff', opacity: orb * (1 - d / 260), boxShadow: '0 0 12px #bfe6ff' }} />
      })}
    </AbsoluteFill>
  )
}

/** A recording on a rounded screen in a dark room that zooms until it fills the frame (by `frames`). */
export function ScreenZoom({ src, from = 0, frames = 60, still = 18 }: { src: string; from?: number; frames?: number; still?: number }) {
  const frame = useCurrentFrame()
  const k = interpolate(frame, [still, frames], [0, 1], { ...clamp, easing: ease })
  const s = interpolate(k, [0, 1], [0.56, 1])
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, #3a2a1c 0%, #140d08 75%)', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `scale(${s})`, borderRadius: interpolate(k, [0, 1], [70, 0]), overflow: 'hidden', border: `${interpolate(k, [0, 1], [26, 0])}px solid #1c1410`, boxShadow: `0 0 ${interpolate(k, [0, 1], [120, 0])}px rgba(143,211,255,0.35)` }}>
        {rec(src, from, 1, { position: 'absolute', left: 0, top: 0, width: W, height: H })}
      </div>
    </AbsoluteFill>
  )
}

/** A page of a real project document (lines as written), on paper, pushed in slowly. */
export function DocCard({ title, lines, note }: { title: string; lines: string[]; note?: string }) {
  const frame = useCurrentFrame()
  const push = interpolate(frame, [0, 200], [1, 1.12], clamp)
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 35%, #5a4030 0%, #1c130d 80%)', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 70, top: 560, width: W - 140, padding: '50px 46px', background: '#fffdf6', border: `5px solid ${C.ink}`, borderRadius: 18, transform: `scale(${push}) rotate(-1.5deg)`, boxShadow: '0 40px 80px rgba(0,0,0,0.55)' }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 46, color: C.ink, marginBottom: 26 }}>{title}</div>
        {lines.map((l, i) => (
          <div key={l} style={{ fontFamily: 'Consolas, "Courier New", monospace', fontSize: 27, lineHeight: '44px', color: '#3d3a36', opacity: interpolate(frame, [8 + i * 6, 18 + i * 6], [0, 1], clamp), borderBottom: '2px solid #e8dfcc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {l}
          </div>
        ))}
        {note ? <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 26, color: '#8a7a66', marginTop: 20 }}>{note}</div> : null}
      </div>
    </AbsoluteFill>
  )
}

const KEYWORDS = /\b(const|let|export|function|return|while|import|from|type|if|else|new|switch|case|default)\b/g
function colour(line: string): ReactNode {
  if (/^\s*(\/\/|\/\*\*|\*)/.test(line)) return <span style={{ color: '#7f9a6e' }}>{line}</span>
  const parts: ReactNode[] = []
  let last = 0
  for (const m of line.matchAll(new RegExp(`'[^']*'|${KEYWORDS.source}`, 'g'))) {
    parts.push(line.slice(last, m.index))
    parts.push(<span key={m.index} style={{ color: m[0].startsWith("'") ? '#f2b872' : '#8fd3ff' }}>{m[0]}</span>)
    last = (m.index ?? 0) + m[0].length
  }
  parts.push(line.slice(last))
  return parts
}

/** Real source code (copied as written) on a dark editor panel, scrolling slowly. */
export function CodePanel({ file, code, y = 520, scroll = 0 }: { file: string; code: string; y?: number; scroll?: number }) {
  const frame = useCurrentFrame()
  const dy = interpolate(frame, [10, 150], [0, scroll], { ...clamp, easing: ease })
  const lines = code.split('\n')
  return (
    <div style={{ position: 'absolute', left: 40, top: y, width: W - 80, height: 820, background: '#1e1b18', border: `5px solid ${C.ink}`, borderRadius: 22, overflow: 'hidden', boxShadow: '0 40px 80px rgba(0,0,0,0.6)' }}>
      <div style={{ height: 62, background: '#2b2621', display: 'flex', alignItems: 'center', gap: 12, padding: '0 24px', fontFamily: BODY, fontWeight: 700, fontSize: 26, color: '#d8ccb8' }}>
        {['#e2574c', '#f7c843', '#8bc34a'].map((c) => (
          <div key={c} style={{ width: 18, height: 18, borderRadius: 999, background: c }} />
        ))}
        <span style={{ marginLeft: 12 }}>{file}</span>
      </div>
      <div style={{ position: 'absolute', top: 80 - dy, left: 0, right: 0, fontFamily: 'Consolas, "Courier New", monospace', fontSize: 24, lineHeight: '38px', color: '#efe6d6' }}>
        {lines.map((l, i) => (
          <div key={i} style={{ display: 'flex', whiteSpace: 'pre' }}>
            <span style={{ width: 66, textAlign: 'right', paddingRight: 18, color: '#6d6257', flex: 'none' }}>{i + 1}</span>
            <span style={{ overflow: 'hidden' }}>{colour(l)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Real command output (as it printed), typed onto a small terminal. */
export function Terminal({ lines, y = 1080, every = 10 }: { lines: string[]; y?: number; every?: number }) {
  const frame = useCurrentFrame()
  const s = spring({ frame, fps: 30, config: { damping: 16 } })
  return (
    <div style={{ position: 'absolute', left: 90, top: y, width: W - 180, padding: '26px 30px', background: '#0f1412', border: `5px solid ${C.ink}`, borderRadius: 20, transform: `translateY(${(1 - s) * 80}px)`, opacity: s, boxShadow: '0 30px 70px rgba(0,0,0,0.6)' }}>
      {lines.map((l, i) => (
        <div key={i} style={{ fontFamily: 'Consolas, "Courier New", monospace', fontSize: 28, lineHeight: '44px', color: l.includes('passed') ? '#8bc34a' : '#c9d6cf', whiteSpace: 'pre', opacity: frame >= 6 + i * every ? 1 : 0 }}>
          {l}
        </div>
      ))}
    </div>
  )
}

/** A big number that counts down each second, inside a ring that empties. */
export function Countdown({ from = 5, x = W - 170, y = 600, size = 220 }: { from?: number; x?: number; y?: number; size?: number }) {
  const frame = useCurrentFrame()
  const n = Math.max(1, from - Math.floor(frame / 30))
  const inSec = (frame % 30) / 30
  const pop = interpolate(inSec, [0, 0.15, 0.3], [1.35, 0.95, 1], clamp)
  const left = 1 - Math.min(1, frame / (from * 30))
  const r = size / 2 - 12
  const len = 2 * Math.PI * r
  return (
    <div style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size }}>
      <svg width={size} height={size} style={{ position: 'absolute', inset: 0 }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill={C.ink} stroke="#5a4636" strokeWidth={16} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={n <= 2 ? C.danger : C.gold} strokeWidth={16} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - left)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: DISPLAY, fontWeight: 700, fontSize: size * 0.5, color: C.cream, transform: `scale(${pop})` }}>{n}</div>
    </div>
  )
}

/** The myth: a dark stage with a big glowing question mark; at `strike` a red cross stamps over it. */
export function MythCard({ strike }: { strike: number }) {
  const frame = useCurrentFrame()
  const glow = 0.6 + Math.sin(frame / 7) * 0.2
  const st = spring({ frame: frame - strike, fps: 30, config: { damping: 9, stiffness: 180 } })
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 55%, #2a2440 0%, #0b0a12 75%)' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 820, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 700, fontSize: 520, lineHeight: '520px', color: '#cfc6ff', textShadow: `0 0 ${60 * glow}px rgba(160,140,255,${glow})`, opacity: interpolate(frame, [0, 12], [0, 1], clamp) }}>?</div>
      {frame >= strike ? (
        <div style={{ position: 'absolute', left: W / 2 - 260, top: 860, width: 520, height: 520, transform: `scale(${2 - st}) rotate(-8deg)`, opacity: Math.min(1, st * 1.4) }}>
          <div style={{ position: 'absolute', left: 230, top: -40, width: 60, height: 600, background: C.danger, borderRadius: 30, transform: 'rotate(45deg)', boxShadow: '0 0 30px rgba(226,87,76,0.7)' }} />
          <div style={{ position: 'absolute', left: 230, top: -40, width: 60, height: 600, background: C.danger, borderRadius: 30, transform: 'rotate(-45deg)', boxShadow: '0 0 30px rgba(226,87,76,0.7)' }} />
        </div>
      ) : null}
    </AbsoluteFill>
  )
}

/** A full-screen notebook page that turns away (left edge as the spine) to show the shot underneath. */
export function PageTurn({ frames = 30, delay = 0 }: { frames?: number; delay?: number }) {
  const frame = useCurrentFrame()
  const k = interpolate(frame, [delay, delay + frames], [0, 1], { ...clamp, easing: (t) => t * t })
  if (k >= 1) return null
  const hand: CSSProperties = { fontFamily: BODY, fontWeight: 700, color: '#2f4a7a', fontSize: 64, lineHeight: '120px' }
  return (
    <AbsoluteFill style={{ perspective: 2200 }}>
      <AbsoluteFill style={{ background: `rgba(0,0,0,${0.5 * (1 - k)})` }} />
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '0% 50%', transform: `rotateY(${-k * 105}deg)`, background: 'repeating-linear-gradient(180deg, #fffdf6 0 118px, #b9d3ee 118px 122px)', boxShadow: `inset ${-60 * k}px 0 80px rgba(0,0,0,${0.35 * k})`, backfaceVisibility: 'hidden' }}>
        <div style={{ position: 'absolute', left: 120, top: 0, width: 5, height: '100%', background: '#e88' }} />
        <div style={{ position: 'absolute', left: 170, top: 260, ...hand }}>
          <div>a² + b² = c²</div>
          <div>3² + 4² = ?</div>
          <div>2x + 5 = 17</div>
        </div>
      </div>
    </AbsoluteFill>
  )
}

/**
 * A computer (desktop footage, 1280 × 720) with a phone held sideways (phone footage) in front of its lower right
 * corner, both playing at once; everything sits between the headline and the subtitles.
 */
export function TwoDevices({ desktop, phone, rate = 1 }: { desktop: { src: string; from: number }; phone: { src: string; from: number }; rate?: number }) {
  const frame = useCurrentFrame()
  const s = spring({ frame, fps: 30, config: { damping: 14, stiffness: 120 } })
  const mw = 860
  const mh = Math.round((mw * 608) / 1080)
  const pw = 600
  const ph = Math.round((pw * 498) / 1080)
  const top = 670
  const mx = 60
  const px = W - 60 - pw
  const py = top + mh - 130
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: 'hidden' }}>
      {rec(desktop.src, desktop.from, rate, { position: 'absolute', height: H, left: '50%', transform: 'translateX(-50%) scale(1.2)', filter: 'blur(30px) brightness(0.45)' })}
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${0.88 + s * 0.12})`, opacity: s }}>
        <div style={{ position: 'absolute', left: mx + (mw - 150) / 2, top: top + mh + 20, width: 150, height: 80, background: 'linear-gradient(180deg, #4a3a2c, #2c2118)' }} />
        <div style={{ position: 'absolute', left: mx + (mw - 340) / 2, top: top + mh + 96, width: 340, height: 24, borderRadius: 14, background: '#2c2118' }} />
        <div style={{ position: 'absolute', left: mx - 20, top: top - 20, width: mw + 40, height: mh + 40, borderRadius: 24, background: '#1c1410', border: '6px solid #4a3a2c', boxShadow: '0 40px 90px rgba(0,0,0,0.6)' }}>
          <div style={{ position: 'absolute', left: 20, top: 20, width: mw, height: mh, borderRadius: 8, overflow: 'hidden' }}>{rec(desktop.src, desktop.from, rate, { width: mw, height: mh })}</div>
        </div>
        <div style={{ position: 'absolute', left: px - 30, top: py - 20, width: pw + 60, height: ph + 40, borderRadius: 46, background: '#1c1410', border: '6px solid #4a3a2c', boxShadow: '0 30px 70px rgba(0,0,0,0.7)', transform: `rotate(${(1 - s) * 8 - 3}deg)` }}>
          <div style={{ position: 'absolute', left: 30, top: 20, width: pw, height: ph, borderRadius: 20, overflow: 'hidden' }}>{rec(phone.src, phone.from, rate, { width: pw, height: ph })}</div>
        </div>
      </div>
    </AbsoluteFill>
  )
}

/** Fades the picture to black over the last `frames` frames of its sequence (`len` long). */
export function FadeOut({ len, frames = 20 }: { len: number; frames?: number }) {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const end = Math.min(len, durationInFrames)
  return <AbsoluteFill style={{ background: '#000', opacity: interpolate(frame, [end - frames, end], [0, 1], clamp) }} />
}
