import { canReach } from './prank'
import { catBody } from '../config/game'
import { ward } from '../levels/clinic'
import type { ClinicLevel, Point } from '../levels/lounge'

export class Clinic {
  phase: 'ready' | 'caught' = 'ready'
  opened = new Set<string>()
  key = false
  spotted = false
  carrying = false
  toyX: number
  distraction: 'bell' | 'dog' | undefined
  quietMs = 0
  alertMs = 0
  time = 0
  hintMs = 0
  private introduced = false

  constructor(readonly level: ClinicLevel) {
    this.toyX = level.toy.x
  }

  nurseX(index: number) {
    return ward.patrol[index]! + ward.range * Math.sin(this.time * 2 * Math.PI / ward.periodMs + index)
  }

  resetToy() {
    this.carrying = false
    this.toyX = this.level.toy.x
    this.alertMs = 0
  }

  private drop(x: number) {
    this.carrying = false
    // The toy rolls to floor level. Keep it on the accessible side of the ward door.
    const blocked = this.level.platforms.some(p => !p.oneWay && p.y < this.level.toy.y &&
      p.y + p.height > this.level.toy.y - catBody.height && x > p.x && x < p.x + p.width)
    if (x < 65 || x > this.level.door.x - 80 || blocked) return this.resetToy()
    this.toyX = x
    if (Math.abs(x - this.level.dog.x) <= ward.fetch) {
      this.distraction = 'dog'
      this.quietMs = ward.barkMs
    }
  }

  swat(feet: Point, facing: number) {
    const { bell, cages, alarm } = this.level
    const near = (p: Point) => canReach(feet, facing, p)
    if (this.carrying) this.drop(feet.x + facing * ward.toss)
    else if (near(bell)) {
      this.distraction = 'bell'
      this.quietMs = ward.bellMs
    } else if (near(alarm) && this.opened.size === cages.length && this.phase === 'ready') {
      this.phase = 'caught'
    } else if (near({ x: this.toyX, y: this.level.toy.y })) {
      this.carrying = true
      this.hintMs = 0
    } else {
      const cage = cages.find(c => this.key && !this.opened.has(c.id) && near(c))
      if (!cage) return false
      this.opened.add(cage.id)
    }
    return true
  }

  observe(feet: Point, flat: boolean, ms: number) {
    if (!this.introduced && Math.abs(feet.x - this.toyX) < 235) {
      this.hintMs = ward.hintMs
      this.introduced = true
    }
    if (flat && this.carrying) this.drop(feet.x)
    const { key } = this.level
    if (Math.abs(feet.x - key.x) < 62 && Math.abs(feet.y - key.y) < 85) this.key = true
    const seen = feet.y > ward.safeHeight && ward.patrol.some((_, i) => {
      if (i === 0 && this.distraction) return false
      if (i === 1 && flat && feet.y === this.level.spawn.y) return false
      return Math.abs(feet.x - this.nurseX(i)) < ward.sight
    })
    this.alertMs = seen ? this.alertMs + ms : 0
    if (this.alertMs < ward.alertMs) return false
    this.spotted = true
    return true
  }

  step(ms: number) {
    this.time += ms
    this.hintMs = Math.max(0, this.hintMs - ms)
    this.quietMs = Math.max(0, this.quietMs - ms)
    if (!this.quietMs) this.distraction = undefined
  }
}
