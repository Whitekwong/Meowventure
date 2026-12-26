import { flight as f } from '../levels/roof'
import type { RoofLevel, Point } from '../levels/lounge'
import { Climber } from './dispatch'
import { canReach } from './prank'

export class Rooftop extends Climber {
  phase: 'ready' | 'aligned' | 'caught' = 'ready'
  mode: 'search' | 'track' | 'intercept' | 'decoy' | 'clear' = 'search'
  drone = f.patrol
  lock = 0
  attempts = 0
  sheltered = false
  private time = 0
  private trail = 0
  private target = 0

  constructor(readonly level: RoofLevel) { super(level.platforms) }

  get gold() { return this.mode === 'clear' && this.attempts === 1 }

  swat(feet: Point, facing: number) {
    const [west, east] = this.level.mirrors
    if (this.phase === 'ready' && canReach(feet, facing, west)) {
      this.phase = 'aligned'
      return true
    }
    if (this.phase !== 'aligned' || !canReach(feet, facing, east)) return false
    this.phase = 'caught'
    this.mode = 'decoy'
    this.lock = 0
    return true
  }

  step(ms: number) { this.time += ms }

  move(feet: Point, speed: number, jump: boolean, ms: number, rising: boolean) {
    const climbing = this.climb(speed, jump, ms)
    if (climbing) return climbing
    const blowing = this.level.vents.some(x => Math.abs(feet.x - x) < f.ventRadius)
    if (rising && blowing && feet.y < this.level.spawn.y && feet.y > 355) return { vx: speed, vy: -f.lift }
    const gust = feet.y < 530 && feet.x < f.finish ? f.wind * Math.sin(this.time / 600) : 0
    return { vx: speed + gust }
  }

  retry() {
    this.detach()
    this.lock = 0
    this.sheltered = false
    this.mode = this.phase === 'caught' ? 'decoy' : 'search'
  }

  observe({ x, y }: Point, flat: boolean, ms: number) {
    this.sheltered = flat && y === this.level.spawn.y && this.level.shelters.some(s => Math.abs(x - s) <= f.shelter)
    if (this.mode === 'clear') return false
    if (x >= f.finish) {
      this.mode = 'clear'
      return false
    }
    if (this.mode === 'decoy') {
      const ad = this.level.mirrors[1].x + 380
      this.drone += (ad - this.drone) * Math.min(1, ms / 200)
      return false
    }
    if (this.mode === 'search') {
      this.drone = f.patrol + f.range * Math.sin(this.time / 1050)
      if (x < f.start) {
        this.lock = !this.sheltered && Math.abs(this.drone - x) <= f.beam ? this.lock + ms : 0
        return this.lock >= f.lockMs
      }
      this.attempts++
      this.trail = x - f.lead
      this.mode = 'track'
    }
    // A dry hiding spot breaks the lock, even if the beam already overtook the cat.
    if (this.sheltered) {
      this.mode = 'track'
      this.trail = x - f.lead
    }
    if (this.mode === 'track') {
      this.lock = 0
      this.trail += ms * f.speed / 1000
      this.drone = this.trail
      if (x <= this.drone + f.beam) {
        this.mode = 'intercept'
        this.target = x + f.beam
      }
      return false
    }
    this.lock += ms
    this.drone += (this.target - this.drone) * Math.min(1, ms / 135)
    if (x > this.target + f.beam) {
      this.lock = 0
      this.trail = x - f.lead / 2
      this.mode = 'track'
      return false
    }
    return this.lock >= f.interceptMs
  }
}
