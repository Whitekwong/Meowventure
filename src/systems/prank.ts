import { actions, cupMotion as motion } from '../config/game'
import { lounge, type Point } from '../levels/lounge'

const { cup, robot, goal } = lounge
type Phase = 'ready' | 'flying' | 'missed' | 'caught'

export class Prank {
  phase: Phase = 'ready'
  robotX = robot.right
  private direction = -1
  private phaseMs = 0

  get lit() {
    return this.phase === 'ready' && this.aligned && (this.direction < 0 ||
      this.robotX + motion.patrolSpeed * motion.flightMs / 1000 <= robot.target + motion.catchRadius)
  }

  get aligned() {
    return Math.abs(this.robotX - robot.target) <= motion.catchRadius
  }

  swat(feet: Point, facing: number) {
    const distance = cup.x - feet.x
    if (this.phase !== 'ready' || facing !== 1 || distance < 0 ||
        distance > actions.punchReach || Math.abs(feet.y - cup.y) > 32) return false
    this.phase = 'flying'
    this.phaseMs = 0
    return true
  }

  step(ms: number) {
    this.phaseMs += ms
    if (this.phase === 'caught') {
      this.robotX = Math.min(goal.x + 75, this.robotX + motion.deliverySpeed * ms / 1000)
      return
    }
    this.robotX += this.direction * motion.patrolSpeed * ms / 1000
    if (this.robotX <= robot.left || this.robotX >= robot.right) {
      this.robotX = Math.min(robot.right, Math.max(robot.left, this.robotX))
      this.direction *= -1
    }
    if (this.phase === 'flying' && this.phaseMs >= motion.flightMs) {
      this.phase = this.aligned ? 'caught' : 'missed'
      this.phaseMs = 0
    }
    if (this.phase === 'missed' && this.phaseMs >= motion.resetMs) this.phase = 'ready'
  }

  get pose() {
    const top = robot.y - motion.robotHeight
    if (this.phase === 'caught') return { x: this.robotX, y: top, angle: 0 }
    if (this.phase === 'missed') {
      const t = Math.min(1, this.phaseMs / 320)
      return { x: robot.target + 42 * t, y: top + 28 * t, angle: 90 * t }
    }
    const t = this.phase === 'ready' ? 0 : this.phaseMs / motion.flightMs
    return {
      x: cup.x + (robot.target - cup.x) * t,
      y: cup.y + (top - cup.y) * t - 152 * t * (1 - t),
      angle: 18 * Math.sin(t * Math.PI),
    }
  }
}
