import { chase } from '../levels/market'
import type { MarketLevel, Point } from '../levels/lounge'
import { canReach } from './prank'

export class Market {
  phase: 'ready' | 'rolling' | 'waiting' | 'chasing' | 'caught' = 'ready'
  crashMs = 0
  attempts = 0
  dogX = 0
  slowMs = 0
  tipped = new Set<string>()

  constructor(readonly level: MarketLevel) {}

  get gold() {
    return this.phase === 'caught' && this.attempts === 1
  }

  swat(feet: Point, facing: number) {
    if (this.phase === 'ready' && canReach(feet, facing, this.level.grill)) {
      this.phase = 'rolling'
      return true
    }
    if (this.phase !== 'chasing') return false
    const crate = this.level.crates.find(c => !this.tipped.has(c.id) && canReach(feet, facing, c))
    if (!crate) return false
    this.tipped.add(crate.id)
    this.slowMs = chase.slowMs
    return true
  }

  step(ms: number) {
    if (this.phase === 'rolling') {
      this.crashMs = Math.min(chase.crashMs, this.crashMs + ms)
      if (this.crashMs === chase.crashMs) this.phase = 'waiting'
    }
    if (this.phase !== 'chasing') return
    const speed = this.dogX < this.level.water.x ? chase.speed : chase.sprint
    this.dogX += speed * Math.max(0, ms - this.slowMs) / 1000
    this.slowMs = Math.max(0, this.slowMs - ms)
  }

  observe(x: number) {
    if (this.phase === 'waiting' && x >= chase.start) {
      this.phase = 'chasing'
      this.dogX = chase.start - chase.lead
      this.attempts++
    }
    if (this.phase !== 'chasing') return false
    if (x <= this.dogX + chase.reach) return true
    if (x >= chase.finish) this.phase = 'caught'
    return false
  }

  retryChase() {
    if (this.phase !== 'chasing') return
    this.phase = 'waiting'
    this.slowMs = 0
    this.tipped.clear()
  }
}
