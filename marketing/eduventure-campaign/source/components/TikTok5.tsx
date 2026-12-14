import { AbsoluteFill, interpolate, random, spring, useCurrentFrame } from 'remotion'
import { C, DISPLAY, W } from '../styles/theme'

// Pieces for TikTok videos 31–40: a big number that lands, the quiz's question mark and subjects, a dark title
// card for the duel, and a dimmer over footage. Drawn effects around real recordings, never game footage.

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

/** One huge number that lands with a bounce and a ring of light (video 32's "5"). */
export function BigNumber({ n, y = 980, size = 520 }: { n: string; y?: number; size?: number }) {
  const frame = useCurrentFrame()
  const s = spring({ frame, fps: 30, config: { damping: 8, stiffness: 160 } })
  const ring = interpolate(frame, [0, 22], [0.4, 2.2], clamp)
  const ringA = interpolate(frame, [0, 22], [0.9, 0], clamp)
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: W / 2 - 260, top: y - 260, width: 520, height: 520, borderRadius: 999, border: `18px solid ${C.gold}`, opacity: ringA, transform: `scale(${ring})` }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: y - size * 0.62, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 700, fontSize: size, lineHeight: `${size * 1.2}px`, color: C.gold, WebkitTextStroke: `14px ${C.ink}`, paintOrder: 'stroke fill', textShadow: '0 22px 0 #5c3a24, 0 30px 60px rgba(0,0,0,0.5)', transform: `scale(${s}) rotate(${(1 - s) * -12}deg)` }}>{n}</div>
    </AbsoluteFill>
  )
}

/** Video 35's opening: a glowing question mark, then the four subjects pop in around it, one by one. */
export function SubjectBoard({ subjects, every = 14, start = 24 }: { subjects: string[]; every?: number; start?: number }) {
  const frame = useCurrentFrame()
  const glow = 0.6 + Math.sin(frame / 7) * 0.2
  const q = spring({ frame, fps: 30, config: { damping: 10, stiffness: 120 } })
  const spots: [number, number][] = [[300, 1010], [780, 1010], [300, 1180], [780, 1180]]
  const tones = ['#f7c843', '#8fd3ff', '#f7a8c4', '#a5d86a']
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(42,36,64,0.82) 0%, rgba(11,10,18,0.92) 75%)' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 470, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 700, fontSize: 420, lineHeight: '420px', color: '#fff3c0', textShadow: `0 0 ${60 * glow}px rgba(247,200,67,${glow})`, transform: `scale(${q})` }}>?</div>
      {subjects.map((s, i) => {
        const k = spring({ frame: frame - start - i * every, fps: 30, config: { damping: 9, stiffness: 170 } })
        const [x, y] = spots[i]
        return (
          <div key={s} style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${k}) rotate(${(random(`sb${i}`) - 0.5) * 8}deg)`, background: tones[i], color: C.ink, border: `6px solid ${C.ink}`, borderRadius: 28, padding: '14px 26px', fontFamily: DISPLAY, fontWeight: 700, fontSize: 50, whiteSpace: 'nowrap', boxShadow: `0 8px 0 ${C.woodDark}, 0 16px 30px rgba(0,0,0,0.35)` }}>
            {s}
          </div>
        )
      })}
    </AbsoluteFill>
  )
}

/** A dark arena title over footage: the words land and glow, two beams of light rise behind them. */
export function ShowdownTitle({ top, bottom, y = 820, scale = 1 }: { top: string; bottom: string; y?: number; scale?: number }) {
  const frame = useCurrentFrame()
  const inA = spring({ frame: frame - 6, fps: 30, config: { damping: 12, stiffness: 140 } })
  const inB = spring({ frame: frame - 16, fps: 30, config: { damping: 12, stiffness: 140 } })
  const glow = interpolate(frame, [20, 40, 70], [0, 50, 24], clamp)
  const word = (text: string, k: number, size: number, color: string) => (
    <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: size, lineHeight: `${size * 1.05}px`, letterSpacing: 6, color, WebkitTextStroke: `10px ${C.ink}`, paintOrder: 'stroke fill', transform: `scale(${0.6 + 0.4 * k})`, opacity: k, textShadow: `0 0 ${glow}px rgba(247,200,67,0.9), 0 12px 0 #2a1a10` }}>
      {text}
    </div>
  )
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 48%, rgba(20,12,30,0.55) 0%, rgba(4,3,8,0.9) 70%)' }}>
      {[0, 1].map((i) => (
        <div key={i} style={{ position: 'absolute', left: i ? W - 80 : 80, top: y - 140, width: 6, height: 420, background: `linear-gradient(${C.gold}, transparent)`, opacity: interpolate(frame, [8, 24], [0, 0.8], clamp), transform: `rotate(${i ? 18 : -18}deg) translateY(${interpolate(frame, [8, 50], [200, -60], clamp)}px)`, boxShadow: `0 0 30px ${C.gold}` }} />
      ))}
      <div style={{ position: 'absolute', left: 0, right: 0, top: y - 150, display: 'grid', justifyItems: 'center', gap: 10 }}>
        {word(top, inA, 132 * scale, C.cream)}
        {word(bottom, inB, 190 * scale, C.gold)}
      </div>
    </AbsoluteFill>
  )
}

/** Darkens the footage under it (for a title over gameplay). */
export function Dim({ to = 0.55, frames = 12 }: { to?: number; frames?: number }) {
  const frame = useCurrentFrame()
  return <AbsoluteFill style={{ background: '#05040a', opacity: interpolate(frame, [0, frames], [0, to], clamp) }} />
}
