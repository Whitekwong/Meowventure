import { actions, movement } from '../config/game'

export type Action = 'left' | 'right' | 'jump' | 'punch' | 'flatten'

// Each physical key or contact owns only its own action.
export class Movement {
  private held = new Map<string | number, Action>()
  private punchQueued = false
  private queuedMs = 0
  private graceMs = 0

  active(action: Action) {
    for (const value of this.held.values()) {
      if (value === action) return true
    }
    return false
  }

  press(source: string | number, action: Action) {
    if (action === 'punch' && !this.active('punch')) this.punchQueued = true
    if (action === 'jump' && !this.active('jump')) this.queuedMs = movement.bufferMs
    this.held.set(source, action)
  }

  release(source: string | number) {
    this.held.delete(source)
  }

  clear() {
    this.held.clear()
    this.punchQueued = false
    this.graceMs = 0
    this.queuedMs = 0
  }

  // Called after each fixed physics step. Consume a jump only once, including
  // when a short tap was pressed and released between two steps.
  step(grounded: boolean, elapsedMs: number, flat = false) {
    const direction = Number(this.active('right')) - Number(this.active('left'))
    this.graceMs = grounded ? movement.coyoteMs : Math.max(0, this.graceMs - elapsedMs)
    const punch = this.punchQueued && !flat
    this.punchQueued = false
    if (flat) this.queuedMs = 0
    const jump = this.queuedMs > 0 && this.graceMs > 0
    if (jump) this.graceMs = 0
    this.queuedMs = jump ? 0 : Math.max(0, this.queuedMs - elapsedMs)
    return { speed: direction * (flat ? actions.crawlSpeed : movement.speed), jump, punch }
  }
}
