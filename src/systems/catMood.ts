import type { Cat } from '../config/cats'
import { actions, details } from '../config/game'

export type Mood = 'idle' | 'grooming' | 'embarrassed'

const visitorOrder: Cat['id'][] = ['british', 'siamese', 'ragdoll', 'orange', 'exotic']

export class CatMood {
  private idleMs = 0
  private embarrassedMs = 0
  private pendingEmbarrass = false
  private groomElapsedMs = 0

  get state(): Mood {
    if (this.embarrassedMs > 0) return 'embarrassed'
    if (this.idleMs >= details.groomIdleMs) return 'grooming'
    return 'idle'
  }

  get groomMs() {
    return this.groomElapsedMs
  }

  get embarrassedProgress() {
    return this.embarrassedMs > 0 ? 1 - this.embarrassedMs / details.embarrassedMs : 0
  }

  markMistake() {
    this.pendingEmbarrass = true
    this.idleMs = 0
    this.groomElapsedMs = 0
    this.embarrassedMs = 0
  }

  reset() {
    this.pendingEmbarrass = false
    this.idleMs = 0
    this.groomElapsedMs = 0
    this.embarrassedMs = 0
  }

  step(params: {
    deltaMs: number
    standing: boolean
    moving: boolean
    flat: boolean
    hasInput: boolean
    punching: boolean
  }) {
    const { deltaMs, standing, moving, flat, hasInput, punching } = params
    if (hasInput || moving || flat || punching) {
      this.reset()
      return
    }
    if (this.pendingEmbarrass && standing) {
      this.pendingEmbarrass = false
      this.embarrassedMs = details.embarrassedMs
      return
    }
    if (this.embarrassedMs > 0) {
      this.embarrassedMs = Math.max(0, this.embarrassedMs - deltaMs)
      return
    }
    if (standing) {
      const prev = this.idleMs
      this.idleMs += deltaMs
      if (this.idleMs >= details.groomIdleMs) {
        this.groomElapsedMs += prev >= details.groomIdleMs ? deltaMs : this.idleMs - details.groomIdleMs
      }
      return
    }
    this.idleMs = 0
    this.groomElapsedMs = 0
  }
}

export function visualFacingFor(facing: number, mood: CatMood, reducedMotion: boolean) {
  if (mood.state !== 'embarrassed' || reducedMotion) return facing
  const p = mood.embarrassedProgress
  if (p >= 1 / 3 && p < 2 / 3) return facing
  return -facing
}

export function pickVisitors(playerId: Cat['id']): [Cat['id'], Cat['id']] {
  const candidates = visitorOrder.filter(id => id !== playerId)
  return [candidates[0]!, candidates[1]!]
}

export function visitorCount(falls: number) {
  if (falls >= details.extraVisitorFails) return 2
  if (falls >= actions.failLimit) return 1
  return 0
}
