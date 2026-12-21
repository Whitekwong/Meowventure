import { actions } from '../config/game'
import type { ChristmasLevel, Point } from '../levels/lounge'

export class Bells {
  readonly rung = new Set<string>()
  phase: 'ready' | 'caught' = 'ready'

  constructor(readonly level: ChristmasLevel) {}

  swat(feet: Point, facing: number) {
    const bell = this.level.bells.find(b => {
      const distance = (b.x - feet.x) * facing
      return !this.rung.has(b.id) && distance >= 0 && distance <= actions.punchReach &&
        Math.abs(b.y - feet.y) <= 32
    })
    if (!bell) return false
    this.rung.add(bell.id)
    return true
  }

  step() {
    if (this.rung.size === this.level.bells.length) this.phase = 'caught'
  }
}
