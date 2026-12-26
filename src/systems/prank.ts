import { actions, cupMotion as motion } from '../config/game'
import { lounge, type RobotLevel, type Point } from '../levels/lounge'

export function canReach(feet: Point, facing: number, item: Point) {
  const distance = (item.x - feet.x) * facing
  return distance >= 0 && distance <= actions.punchReach && Math.abs(item.y - feet.y) < 30
}

type Phase = 'ready' | 'flying' | 'missed' | 'caught'

export class Prank {
  phase: Phase = 'ready'
  robotX: number

  constructor(private readonly level: RobotLevel = lounge) {
    this.robotX = level.robot.right
  }
  private direction = -1
  private phaseMs = 0

  get lit() {
    const { robot } = this.level
    return this.phase === 'ready' && this.aligned && (this.direction < 0 ||
      this.robotX + motion.patrolSpeed * motion.flightMs / 1000 <= robot.target + motion.catchRadius)
  }

  get aligned() {
    const { robot } = this.level
    return Math.abs(this.robotX - robot.target) <= motion.catchRadius
  }

  swat(feet: Point, facing: number) {
    const { prankItem } = this.level
    const distance = prankItem.x - feet.x
    if (this.phase !== 'ready' || facing !== 1 || distance < 0 ||
        distance > actions.punchReach || Math.abs(feet.y - prankItem.y) > 32) return false
    this.phase = 'flying'
    this.phaseMs = 0
    return true
  }

  step(ms: number) {
    const { robot, goal } = this.level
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

  get flourProgress() {
    return this.phase === 'flying' ? Math.max(0, (this.phaseMs - 160) / (motion.flightMs - 160)) : 0
  }

  get pose() {
    const { robot, prankItem } = this.level
    const top = robot.y - motion.robotHeight
    if (this.level.id === 'kitchen') {
      const t = this.phase === 'ready' ? 0 : this.phase === 'flying' ? Math.min(1, this.phaseMs / 200) : 1
      return { x: prankItem.x + t * 6, y: prankItem.y - t * 32, angle: 90 * t }
    }
    if (this.phase === 'caught') return { x: this.robotX, y: top, angle: 0 }
    if (this.phase === 'missed') {
      const t = Math.min(1, this.phaseMs / 320)
      return { x: robot.target + 42 * t, y: top + 28 * t, angle: 90 * t }
    }
    const t = this.phase === 'ready' ? 0 : this.phaseMs / motion.flightMs
    return {
      x: prankItem.x + (robot.target - prankItem.x) * t,
      y: prankItem.y + (top - prankItem.y) * t - 152 * t * (1 - t),
      angle: 18 * Math.sin(t * Math.PI),
    }
  }
}
