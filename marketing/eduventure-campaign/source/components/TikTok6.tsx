import { AbsoluteFill, interpolate, random, spring, useCurrentFrame } from 'remotion'
import { BODY, C, DISPLAY, W } from '../styles/theme'

// Pieces for TikTok videos 41–50: symbols that float over real footage for each subject (video 42) and the quiz card
// of video 49. Drawn effects around real recordings, never game footage or game screens.

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

const Atom = ({ size, color }: { size: number; color: string }) => (
  <svg width={size} height={size} viewBox="-50 -50 100 100">
    {[0, 60, 120].map((r) => (
      <ellipse key={r} rx={44} ry={16} fill="none" stroke={color} strokeWidth={5} transform={`rotate(${r})`} />
    ))}
    <circle r={9} fill={color} />
  </svg>
)
const Planet = ({ size, color }: { size: number; color: string }) => (
  <svg width={size} height={size} viewBox="-50 -50 100 100">
    <circle r={24} fill={color} />
    <ellipse rx={46} ry={12} fill="none" stroke={color} strokeWidth={5} transform="rotate(-18)" />
  </svg>
)

/** Symbols drifting up over the footage, each with its own speed, sway and turn; 'atom' and 'planet' are drawn. */
export function Glyphs({ items, seed, color = '#fff6d6', count = 14 }: { items: string[]; seed: string; color?: string; count?: number }) {
  const frame = useCurrentFrame()
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {Array.from({ length: count }, (_, i) => {
        const r = (k: string) => random(`${seed}-${i}-${k}`)
        const item = items[i % items.length]
        const size = 70 + r('s') * 90
        const x = 60 + r('x') * (W - 200)
        const speed = 2.2 + r('v') * 2.4
        const y = 1500 - ((frame * speed + r('y') * 1300) % 1300)
        const sway = Math.sin(frame / (18 + r('w') * 14) + r('p') * 6) * 26
        const fade = interpolate(frame, [0, 14], [0, 1], clamp) * interpolate(y, [200, 380, 1300, 1500], [0, 0.85, 0.85, 0], clamp)
        const style = { position: 'absolute' as const, left: x + sway, top: y, opacity: fade, transform: `rotate(${(r('r') - 0.5) * 40 + frame * (r('t') - 0.5) * 0.8}deg)`, filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.45))' }
        if (item === 'atom') return <div key={i} style={style}><Atom size={size} color={color} /></div>
        if (item === 'planet') return <div key={i} style={style}><Planet size={size} color={color} /></div>
        return (
          <div key={i} style={{ ...style, fontFamily: DISPLAY, fontWeight: 700, fontSize: size * 0.7, color, WebkitTextStroke: `4px ${C.ink}`, paintOrder: 'stroke fill' }}>
            {item}
          </div>
        )
      })}
    </AbsoluteFill>
  )
}

/** Video 49's question, large: the question, four options; from `reveal` the right one turns green and the rest dim. */
export function QuizCard({ question, options, answer, reveal, y = 700 }: { question: string; options: string[]; answer: number; reveal: number; y?: number }) {
  const frame = useCurrentFrame()
  const inn = spring({ frame, fps: 30, config: { damping: 14, stiffness: 120 } })
  const shown = frame >= reveal
  const pop = spring({ frame: frame - reveal, fps: 30, config: { damping: 9, stiffness: 180 } })
  return (
    <div style={{ position: 'absolute', left: 70, right: 70, top: y, transform: `translateY(${(1 - inn) * 60}px)`, opacity: inn }}>
      <div style={{ background: C.cream, border: `6px solid ${C.ink}`, borderRadius: 32, padding: '30px 34px', boxShadow: '0 14px 0 #5c3a24, 0 24px 50px rgba(0,0,0,0.45)', fontFamily: BODY, fontWeight: 800, fontSize: 50, lineHeight: '64px', color: C.ink, textAlign: 'center' }}>
        {question}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22, marginTop: 30 }}>
        {options.map((o, i) => {
          const right = i === answer
          const bg = shown ? (right ? C.grass : '#d9cbb4') : '#fff8e6'
          return (
            <div
              key={o}
              style={{
                display: 'flex', alignItems: 'center', gap: 16, padding: '20px 22px', borderRadius: 24, border: `5px solid ${C.ink}`, background: bg,
                opacity: shown && !right ? 0.55 : 1, transform: shown && right ? `scale(${1 + pop * 0.06})` : undefined,
                boxShadow: '0 8px 0 rgba(60,38,22,0.55)', fontFamily: BODY, fontWeight: 800, fontSize: 44, color: C.ink,
              }}
            >
              <span style={{ display: 'grid', placeItems: 'center', width: 62, height: 62, borderRadius: 999, background: C.ink, color: C.cream, fontFamily: DISPLAY, fontSize: 38, flex: 'none' }}>
                {shown && right ? '✓' : 'ABCD'[i]}
              </span>
              <span>{o}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
