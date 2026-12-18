import { actions } from '../config/game'
import type { BalconyLevel, Point } from '../levels/lounge'

const flightMs = 560
const tolerance = 32

export class Laundry {
  readonly pot
  private flights = new Map<string, number>()

  constructor(readonly level: BalconyLevel) {
    this.pot = level.platforms.find(p => p.id === 'pot')!
  }

  get count() {
    let landed = 0
    for (const time of this.flights.values()) if (time === flightMs) landed++
    return landed
  }

  phase: 'ready' | 'caught' = 'ready'

  target(feet: Point, facing: number) {
    return this.level.socks.find(sock => {
      const distance = (sock.x - feet.x) * facing
      return !this.flights.has(sock.id) && sock.facing === facing && distance >= 0 &&
        distance <= actions.punchReach && Math.abs(sock.y - feet.y) <= tolerance
    })
  }

  swat(feet: Point, facing: number) {
    const sock = this.target(feet, facing)
    if (!sock) return false
    this.flights.set(sock.id, 0)
    return true
  }

  step(ms: number) {
    for (const [id, time] of this.flights) {
      if (time < flightMs) this.flights.set(id, Math.min(flightMs, time + ms))
    }
    if (this.count === this.level.socks.length) this.phase = 'caught'
  }

  pose(index: number) {
    const sock = this.level.socks[index]!
    const time = this.flights.get(sock.id)
    const t = (time ?? 0) / flightMs
    const slot = this.pot.x + this.pot.width / 2 + (index - 1) * 50
    return {
      hanging: time === undefined,
      x: sock.x + (slot - sock.x) * t,
      y: sock.y + (this.pot.y + 12 - sock.y) * t - 300 * t * (1 - t),
      angle: sock.facing * (14 * t + 64 * Math.sin(Math.PI * t)),
    }
  }
}
