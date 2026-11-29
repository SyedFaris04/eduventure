import type { Personality } from '../../features/pet/personality'

/**
 * How a pet moves while the hero stands still (brief, part 7.1): playful pets hop, curious ones look around, clever
 * ones tilt their head, brave ones stand tall and calm ones breathe slowly. `t` in seconds.
 */
export function idleMotion(p: Personality, t: number): { y: number; turn: number; tilt: number } {
  switch (p) {
    case 'playful':
      return { y: Math.max(0, Math.sin(t * 6)) * 0.07, turn: 0, tilt: 0 }
    case 'curious':
      return { y: 0, turn: Math.sin(t * 0.9) * 0.6, tilt: 0 }
    case 'clever':
      return { y: 0, turn: 0, tilt: Math.sin(t * 0.7) * 0.15 }
    case 'brave':
      return { y: Math.abs(Math.sin(t * 1.2)) * 0.015, turn: 0, tilt: 0.04 }
    case 'calm':
      return { y: (Math.sin(t * 0.8) + 1) * 0.008, turn: 0, tilt: 0 }
  }
}
