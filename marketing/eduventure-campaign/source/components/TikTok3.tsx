import type { CSSProperties } from 'react'
import { AbsoluteFill, interpolate, OffthreadVideo, random, Sequence, staticFile, useCurrentFrame } from 'remotion'
import { BODY, C, DISPLAY, H, W } from '../styles/theme'

// Pieces for TikTok videos 11–20: a light that opens the dark first frames, a warm morning tint, two players' screens
// side by side, and video 17's study desk. All of them are drawn effects around real recordings, never game footage.

const rec = (src: string, from: number, rate: number, style: CSSProperties) => (
  <OffthreadVideo src={staticFile(`recordings/${src}.mp4`)} startFrom={Math.round(from * 30)} playbackRate={rate} muted style={style} />
)
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

/** Black that a growing circle of light opens, with a soft glow at its edge (lay it over the first shot). */
export function LightOpen({ frames = 75, x = 0.5, y = 0.45 }: { frames?: number; x?: number; y?: number }) {
  const frame = useCurrentFrame()
  const r = interpolate(frame, [8, frames], [0, 140], { ...clamp, easing: (t) => t * t * (3 - 2 * t) })
  const glow = interpolate(frame, [0, 10, frames], [0, 1, 0], clamp)
  if (frame > frames + 2) return null
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${x * 100}% ${y * 100}%, transparent ${r * 0.8}%, rgba(255,236,170,${0.5 * glow}) ${r * 0.8 + 4}%, #000 ${r * 0.8 + 16}%)` }} />
      <div style={{ position: 'absolute', left: x * W - 40, top: y * H - 40, width: 80, height: 80, borderRadius: 999, background: '#fff6d0', opacity: glow * (1 - r / 140), boxShadow: '0 0 120px 60px rgba(255,230,150,0.8)' }} />
    </AbsoluteFill>
  )
}

/** A warm, low-sun tint that fades away over the shot (an editing grade, not the game's lighting). */
export function MorningTint({ frames = 150 }: { frames?: number }) {
  const frame = useCurrentFrame()
  const o = interpolate(frame, [0, frames], [1, 0.25], clamp)
  return <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(255,170,90,0.42) 0%, rgba(255,214,150,0.18) 45%, rgba(0,0,0,0) 75%)', mixBlendMode: 'soft-light', opacity: o }} />
}

/**
 * Two players' screens of the same moment, side by side, each with its player's name above. `show` is how much of
 * each screen is shown, from the top (a duel fills only the top of a phone-shaped page).
 */
export function SideBySide({ left, right, names, show = 0.5, y = 620, rate = 1 }: { left: { src: string; from: number }; right: { src: string; from: number }; names: [string, string]; show?: number; y?: number; rate?: number }) {
  const frame = useCurrentFrame()
  const s = interpolate(frame, [0, 12], [0.9, 1], { ...clamp, easing: (t) => 1 - (1 - t) ** 3 })
  const sw = 510
  const full = Math.round((sw * H) / W)
  const sh = Math.round(full * show)
  const screen = (x: number, src: { src: string; from: number }, name: string, bg: string) => (
    <>
      <div style={{ position: 'absolute', left: x + sw / 2, top: y - 58, transform: 'translateX(-50%)', background: bg, color: C.ink, border: `4px solid ${C.ink}`, borderRadius: 999, padding: '2px 22px', fontFamily: DISPLAY, fontWeight: 700, fontSize: 34 }}>{name}</div>
      <div style={{ position: 'absolute', left: x, top: y, width: sw, height: sh, borderRadius: 26, overflow: 'hidden', border: `7px solid ${C.ink}`, boxShadow: '0 30px 70px rgba(0,0,0,0.55)', background: C.ink }}>
        {rec(src.src, src.from, rate, { position: 'absolute', left: 0, top: 0, width: sw, height: full })}
      </div>
    </>
  )
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: 'hidden' }}>
      {rec(left.src, left.from, rate, { position: 'absolute', width: W, height: H, transform: 'scale(1.2)', filter: 'blur(30px) brightness(0.45)' })}
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${s})` }}>
        {screen(W / 2 - sw - 10, left, names[0], C.gold)}
        {screen(W / 2 + 10, right, names[1], C.cream)}
        <div style={{ position: 'absolute', left: W / 2 - 50, top: y + sh / 2 - 50, width: 100, height: 100, borderRadius: 999, background: C.danger, border: `6px solid ${C.ink}`, display: 'grid', placeItems: 'center', fontFamily: DISPLAY, fontWeight: 700, fontSize: 42, color: C.cream }}>VS</div>
      </div>
    </AbsoluteFill>
  )
}

const LINES = ['2x + 5 = 17', 'x = ?', '½ + ¼ = ¾', '12 × 8 = 96', 'Luas = ½ × t × l']

/**
 * Video 17's first shot, drawn: a study desk at night with books, a pencil and an open exercise book full of sums.
 * The camera pushes in; from `open` the right-hand page glows and a real recording shows through it, then grows to
 * fill the screen (by `open + 40`).
 */
export function StudyDesk({ src, from = 0, open }: { src: string; from?: number; open: number }) {
  const frame = useCurrentFrame()
  const push = interpolate(frame, [0, open + 10], [1, 1.32], { ...clamp, easing: (t) => t * t * (3 - 2 * t) })
  const glow = interpolate(frame, [open - 20, open], [0, 1], clamp)
  const grow = interpolate(frame, [open, open + 40], [0, 1], { ...clamp, easing: (t) => t * t * (3 - 2 * t) })
  const page = { x: 548, y: 760, w: 380, h: 520 } // the right-hand page, before the push
  // The portal starts as the page (inside the pushed scene) and ends as the whole screen.
  const cx = W / 2 + (page.x + page.w / 2 - W / 2) * push
  const cy = H * 0.52 + (page.y + page.h / 2 - H * 0.52) * push
  const pw = page.w * push
  const ph = page.h * push
  const box = { left: interpolate(grow, [0, 1], [cx - pw / 2, 0]), top: interpolate(grow, [0, 1], [cy - ph / 2, 0]), width: interpolate(grow, [0, 1], [pw, W]), height: interpolate(grow, [0, 1], [ph, H]) }
  const hand: CSSProperties = { fontFamily: BODY, fontWeight: 700, color: '#2f4a7a', fontSize: 40, lineHeight: '62px' }
  return (
    <AbsoluteFill style={{ backgroundColor: '#1c130d', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${push})`, transformOrigin: `50% 52%` }}>
        {/* the wall and a lamp's pool of warm light */}
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 70% 30%, #6b4a2e 0%, #2a1b11 55%, #160e08 100%)' }} />
        {/* the desk */}
        <div style={{ position: 'absolute', left: -60, top: 560, width: W + 120, height: H, background: 'linear-gradient(180deg, #a0683f 0%, #7d4e2d 40%, #5c3a24 100%)', boxShadow: 'inset 0 18px 30px rgba(0,0,0,0.35)' }} />
        {/* a stack of books, left */}
        {['#e2574c', '#4fa3c7', '#8bc34a', '#f7c843'].map((c, i) => (
          <div key={c} style={{ position: 'absolute', left: 60 + i * 6, top: 640 - i * 46, width: 300 - i * 18, height: 46, background: c, border: `4px solid ${C.ink}`, borderRadius: 8, transform: `rotate(${(i % 2 ? -2 : 3)}deg)` }} />
        ))}
        {/* the open exercise book */}
        <div style={{ position: 'absolute', left: 150, top: 740, width: 800, height: 560, transform: 'rotate(-3deg)', filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.5))' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: 400, height: 560, background: 'repeating-linear-gradient(180deg, #fffdf6 0 61px, #b9d3ee 61px 63px)', borderRadius: '18px 4px 4px 18px', border: `4px solid ${C.ink}` }}>
            <div style={{ position: 'absolute', left: 56, top: 0, width: 3, height: '100%', background: '#e88' }} />
            <div style={{ position: 'absolute', left: 74, top: 30, ...hand }}>
              {LINES.map((l) => (
                <div key={l}>{l}</div>
              ))}
            </div>
          </div>
          <div style={{ position: 'absolute', left: 398, top: 0, width: 400, height: 560, background: 'repeating-linear-gradient(180deg, #fffdf6 0 61px, #b9d3ee 61px 63px)', borderRadius: '4px 18px 18px 4px', border: `4px solid ${C.ink}`, boxShadow: `0 0 ${80 * glow}px ${30 * glow}px rgba(143,211,255,${0.8 * glow})` }}>
            <div style={{ position: 'absolute', left: 40, top: 30, ...hand }}>
              <div>a² + b² = c²</div>
              <div>3² + 4² = ?</div>
            </div>
          </div>
        </div>
        {/* a pencil */}
        <div style={{ position: 'absolute', left: 640, top: 1330, width: 360, height: 30, background: 'linear-gradient(90deg, #f7c843 0 88%, #f2b872 88% 96%, #3b2a1e 96%)', border: `4px solid ${C.ink}`, borderRadius: 6, transform: 'rotate(-18deg)' }} />
      </div>
      {/* the page becomes a window into the game */}
      {frame >= open - 4 ? (
        <div style={{ position: 'absolute', ...box, overflow: 'hidden', borderRadius: interpolate(grow, [0, 1], [10, 0]), opacity: interpolate(frame, [open - 4, open + 6], [0, 1], clamp) }}>
          {/* the recording starts at `from` when the page opens */}
          <Sequence from={open - 4} layout="none">
            {rec(src, from, 1, { position: 'absolute', left: '50%', top: '50%', width: W, height: H, transform: `translate(-50%, -50%) scale(${interpolate(grow, [0, 1], [0.6, 1])})` })}
          </Sequence>
        </div>
      ) : null}
      {/* sparkles leaving the page as it opens */}
      {Array.from({ length: 18 }, (_, i) => {
        const t = frame - open + 10 - random(`d${i}`) * 20
        if (t < 0 || t > 40) return null
        const a = random(`a${i}`) * Math.PI * 2
        const d = t * (8 + random(`v${i}`) * 10)
        return <div key={i} style={{ position: 'absolute', left: cx + Math.cos(a) * d, top: cy + Math.sin(a) * d, width: 14, height: 14, borderRadius: 999, background: '#fff3a0', opacity: 1 - t / 40, boxShadow: '0 0 18px #fff3a0' }} />
      })}
    </AbsoluteFill>
  )
}
