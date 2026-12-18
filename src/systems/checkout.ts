import { checkout } from '../config/game'
import type { Point, StoreLevel } from '../levels/lounge'

export class Checkout {
  phase: 'ready' | 'scanning' | 'caught' = 'ready'
  scanMs = 0
  liftMs = 0
  flat = false

  constructor(readonly level: StoreLevel) {}

  get open() { return this.liftMs === checkout.openMs }
  get padX() { return this.level.register.x - checkout.buttonOffset }

  observe(feet: Point, flat: boolean, facing: number, ms: number) {
    this.flat = flat
    const { door } = this.level
    const near = Math.abs(feet.x - door.x) <= checkout.sensorRange
    // Once open, keep the whole doorway clear even if the cat jumps or flattens.
    const sensed = near && (this.open || (!flat && feet.y === door.y))
    this.liftMs = sensed ? Math.min(checkout.openMs, this.liftMs + ms) : Math.max(0, this.liftMs - ms)
    if (this.phase === 'scanning' && !this.aligned(feet, facing)) {
      this.phase = 'ready'
      this.scanMs = 0
    }
  }

  aligned(feet: Point, facing: number) {
    return !this.flat && facing === 1 && feet.y === this.level.register.y &&
      Math.abs(feet.x - this.padX) <= checkout.padRadius
  }

  swat(feet: Point, facing: number) {
    if (this.phase !== 'ready' || !this.aligned(feet, facing)) return false
    this.phase = 'scanning'
    return true
  }

  step(ms: number) {
    if (this.phase !== 'scanning') return
    this.scanMs = Math.min(checkout.scanMs, this.scanMs + ms)
    if (this.scanMs === checkout.scanMs) this.phase = 'caught'
  }
}
