import type { CSSProperties } from 'react'
import { AbsoluteFill, interpolate, OffthreadVideo, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { BODY, C, DISPLAY, H, SAFE, W } from '../styles/theme'

// Pieces for TikTok videos 5–10: a computer monitor around desktop footage, a before/after wipe between two real
// recordings, and the floating books and symbols over the real Academic Library (a motion graphic, not game footage).

const rec = (src: string, from: number, rate: number, style: CSSProperties) => (
  <OffthreadVideo src={staticFile(`recordings/${src}.mp4`)} startFrom={Math.round(from * 30)} playbackRate={rate} muted style={style} />
)

/** Desktop footage (1080 × 608, a 1280 × 720 window) on a simple monitor with a stand, over its own blurred copy. */
export function MonitorFrame({ src, from = 0, rate = 1, y = 960 }: { src: string; from?: number; rate?: number; y?: number }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const s = spring({ frame, fps, config: { damping: 14, stiffness: 120 } })
  const w = 980
  const h = Math.round((w * 608) / 1080)
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: 'hidden' }}>
      {rec(src, from, rate, { position: 'absolute', height: H, left: '50%', transform: 'translateX(-50%) scale(1.2)', filter: 'blur(30px) brightness(0.5)' })}
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${0.85 + s * 0.15}) translateY(${(1 - s) * 60}px)`, opacity: s }}>
        <div style={{ position: 'absolute', left: (W - 170) / 2, top: y + h / 2 + 14, width: 170, height: 120, background: 'linear-gradient(180deg, #4a3a2c, #2c2118)' }} />
        <div style={{ position: 'absolute', left: (W - 380) / 2, top: y + h / 2 + 126, width: 380, height: 26, borderRadius: 14, background: '#2c2118', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }} />
        <div style={{ position: 'absolute', left: (W - w) / 2 - 22, top: y - h / 2 - 22, width: w + 44, height: h + 44, borderRadius: 26, background: '#1c1410', border: '6px solid #4a3a2c', boxShadow: '0 40px 90px rgba(0,0,0,0.6)' }}>
          <div style={{ position: 'absolute', left: 22, top: 22, width: w, height: h, borderRadius: 8, overflow: 'hidden' }}>{rec(src, from, rate, { width: w, height: h })}</div>
        </div>
      </div>
    </AbsoluteFill>
  )
}

/** Two recordings of the same place on different dates; a divider sweeps across to reveal the newer one. */
export function BeforeAfter({ before, after, labels, sweep = [15, 75] }: { before: { src: string; from: number }; after: { src: string; from: number }; labels: [string, string]; sweep?: [number, number] }) {
  const frame = useCurrentFrame()
  const x = interpolate(frame, sweep, [W * 0.92, W * 0.08], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const full: CSSProperties = { position: 'absolute', width: W, height: H, objectFit: 'cover' }
  const label = (side: 'left' | 'right', bg: string): CSSProperties => ({
    position: 'absolute',
    top: SAFE.top + 330,
    [side]: SAFE.left,
    background: bg,
    color: C.ink,
    border: `4px solid ${C.ink}`,
    borderRadius: 14,
    padding: '6px 16px',
    fontFamily: BODY,
    fontWeight: 800,
    fontSize: 30,
    letterSpacing: 1,
    boxShadow: '0 6px 14px rgba(0,0,0,0.35)',
  })
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: 'hidden' }}>
      {rec(before.src, before.from, 1, full)}
      <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${x}px)` }}>{rec(after.src, after.from, 1, full)}</AbsoluteFill>
      <div style={{ position: 'absolute', left: x - 5, top: 0, width: 10, height: H, background: C.cream, boxShadow: '0 0 24px rgba(0,0,0,0.6)' }} />
      <div style={{ position: 'absolute', left: x - 34, top: H / 2 - 34, width: 68, height: 68, borderRadius: 999, background: C.gold, border: `5px solid ${C.ink}`, display: 'grid', placeItems: 'center', fontFamily: DISPLAY, fontWeight: 700, fontSize: 34, color: C.ink }}>⇆</div>
      {x > W * 0.45 ? <div style={label('left', C.cream)}>{labels[0]}</div> : null}
      {x < W * 0.55 ? <div style={label('right', C.gold)}>{labels[1]}</div> : null}
    </AbsoluteFill>
  )
}

const SYMBOLS = ['π', '√', 'H₂O', 'ABC', 'あ', '中', 'ع', '{ }', '?', '∑', 'DNA', 'x²', '☆', 'Aa', '½']
const COLOURS = ['#e2574c', '#4fa3c7', '#8bc34a', '#f7c843', '#a46bd6', '#f2b872']

/** Floating books and subject symbols drifting up over the real Academic Library, which is blurred behind them. */
export function MagicLibrary({ src, from = 0 }: { src: string; from?: number }) {
  const frame = useCurrentFrame()
  const t = frame / 30
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: 'hidden' }}>
      {rec(src, from, 0.6, { position: 'absolute', width: W, height: H, objectFit: 'cover', transform: 'scale(1.15)', filter: 'blur(10px) brightness(0.45) saturate(1.3)' })}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 55%, rgba(143,211,255,0.28) 0%, rgba(20,12,6,0) 60%)' }} />
      {Array.from({ length: 12 }, (_, i) => {
        const x = 90 + random(`bx${i}`) * (W - 180)
        const y = H - ((random(`by${i}`) * H + t * (60 + random(`bv${i}`) * 50)) % (H + 300)) + 150
        const r = Math.sin(t * 1.2 + i) * 12
        const c = COLOURS[i % COLOURS.length]
        const open = Math.sin(t * 2 + i) * 18
        return (
          <div key={`b${i}`} style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) rotate(${r}deg)`, display: 'flex', filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.45))' }}>
            <div style={{ width: 62, height: 86, background: c, border: `4px solid ${C.ink}`, borderRadius: '10px 2px 2px 10px', transform: `perspective(300px) rotateY(${20 + open}deg)`, transformOrigin: 'right center' }} />
            <div style={{ width: 62, height: 86, background: c, border: `4px solid ${C.ink}`, borderRadius: '2px 10px 10px 2px', transform: `perspective(300px) rotateY(${-20 - open}deg)`, transformOrigin: 'left center' }} />
          </div>
        )
      })}
      {SYMBOLS.map((s, i) => {
        const x = 80 + random(`sx${i}`) * (W - 160)
        const y = H - ((random(`sy${i}`) * H + t * (45 + random(`sv${i}`) * 40)) % (H + 200)) + 100
        const glow = 0.6 + Math.sin(t * 3 + i) * 0.4
        return (
          <div key={`s${i}`} style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%, -50%)', fontFamily: DISPLAY, fontWeight: 700, fontSize: 64 + random(`ss${i}`) * 40, color: C.cream, opacity: 0.55 + glow * 0.45, textShadow: `0 0 ${18 * glow}px ${C.magic}, 0 4px 0 ${C.ink}` }}>
            {s}
          </div>
        )
      })}
    </AbsoluteFill>
  )
}
