/** The chapter quest that restores Greenhaven's Knowledge Crystal (src/features/story/chapters.ts). */
export const crystalRestored = (done: string[]) => done.includes('gh_crystal')

/** Corrupted: dim violet in a slow purple fog that flickers. Restored: bright sky blue, glowing and steady. */
export const crystalLook = (restored: boolean) =>
  restored ? { color: '#5fd4ff', glow: 0.8, fog: false, flicker: 0 } : { color: '#6b3fa0', glow: 0.25, fog: true, flicker: 0.2 }
