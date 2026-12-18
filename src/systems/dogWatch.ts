import { actions, watch } from '../config/game'
import type { GardenLevel, Point } from '../levels/lounge'

const { napMs, warningMs, lookMs, spottedMs, boxRadius, tossMs, lapMs } = watch
const cycle = napMs + warningMs + lookMs

export class DogWatch {
  phase: 'ready' | 'chasing' | 'caught' = 'ready'
  private clock = 0
  private chaseMs = 0
  private exposedMs = 0
  hiddenAt?: number
  noticeMs = 0

  constructor(readonly level: GardenLevel) {}

  get signal() {
    if (this.clock < napMs) return 'sleep'
    return this.clock < napMs + warningMs ? 'warning' : 'look'
  }

  get remaining() {
    if (this.signal === 'sleep') return 1 - this.clock / napMs
    if (this.signal === 'warning') return (napMs + warningMs - this.clock) / warningMs
    return (cycle - this.clock) / lookMs
  }

  boxAt(feet: Point) {
    if (feet.y !== this.level.spawn.y) return
    for (const guard of this.level.guards) {
      const box = guard.boxes.find(x => Math.abs(feet.x - x) <= boxRadius)
      if (box !== undefined) return box
    }
  }

  // Both dogs use the same signal. Only the second one follows the yarn.
  guarding(guard: GardenLevel['guards'][number]) {
    return guard === this.level.guards[0] || this.phase === 'ready'
  }

  observe(feet: Point, flat: boolean, ms: number) {
    this.hiddenAt = flat ? this.boxAt(feet) : undefined
    const seen = this.signal === 'look' && this.hiddenAt === undefined &&
      this.level.guards.some(g => this.guarding(g) && feet.x >= g.left && feet.x <= g.x)
    this.exposedMs = seen ? this.exposedMs + ms : 0
    if (this.exposedMs < spottedMs) return false
    this.exposedMs = 0
    this.noticeMs = 1200
    return true
  }

  canSwat({ x, y }: Point, facing: number) {
    const ball = this.level.yarn
    return this.phase === 'ready' && facing === 1 && ball.x >= x &&
      ball.x - x <= actions.punchReach && Math.abs(ball.y - y) <= 30
  }

  swat(feet: Point, facing: number) {
    if (!this.canSwat(feet, facing)) return false
    this.phase = 'chasing'
    return true
  }

  step(ms: number) {
    this.clock = (this.clock + ms) % cycle
    this.noticeMs = Math.max(0, this.noticeMs - ms)
    if (this.phase !== 'chasing') return
    this.chaseMs = Math.min(tossMs + lapMs, this.chaseMs + ms)
    if (this.chaseMs >= tossMs + lapMs) this.phase = 'caught'
  }

  // The dog starts at the right end of the oval. The ball leads by a sixth of a lap.
  get pose() {
    const { yarn, guards: [, dog] } = this.level
    const lap = Math.max(0, this.chaseMs - tossMs) / lapMs
    const track = (t: number) => {
      const a = 2 * Math.PI * t
      return { x: dog.x - watch.trackWidth / 2 * (1 - Math.cos(a)), y: dog.y - watch.trackHeight / 2 * Math.sin(a) }
    }
    const t = Math.min(1, this.chaseMs / tossMs)
    const target = track(Math.min(1, lap + 1 / 6))
    return {
      dog: track(lap), right: lap > 0.5 && lap < 1, lap,
      ball: {
        x: yarn.x + (target.x - yarn.x) * t,
        y: yarn.y + (target.y - yarn.y) * t - 560 * t * (1 - t),
      },
    }
  }
}
