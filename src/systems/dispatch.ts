import { actions, catBody } from '../config/game'
import { freight } from '../levels/parcel'
import type { ParcelLevel, Point } from '../levels/lounge'

export function scanHits(level: ParcelLevel, feet: Point, flat: boolean) {
  const top = feet.y - (flat ? actions.flatHeight : catBody.height)
  return level.scanners.some(s => Math.abs(feet.x - s.x) <= freight.scanRadius && top < s.y - freight.clearance)
}

export class Climber {
  protected grip = 0
  private kick = 0
  private kickMs = 0

  constructor(private readonly platforms: ParcelLevel['platforms']) {}

  detach() {
    this.grip = this.kickMs = 0
  }

  // Arcade resolves the side collision first. Only an airborne cat can latch on.
  grasp(feet: Point, grounded: boolean, flat: boolean, direction: number) {
    if (grounded || flat || this.kickMs > 0) return this.grip = 0
    for (const p of this.platforms) {
      if (!p.climb || feet.y <= p.y || feet.y - catBody.height >= p.y + p.height) continue
      const half = catBody.width / 2
      const side = Math.abs(feet.x + half - p.x) < 1 ? 1 :
        Math.abs(feet.x - half - p.x - p.width) < 1 ? -1 : 0
      if (p.climb === 'right' && side !== -1) continue
      if (side && (direction === side || (!direction && this.grip === side))) return this.grip = side
    }
    return this.grip = 0
  }

  protected climb(speed: number, jump: boolean, ms: number) {
    if (this.grip && jump) {
      this.kick = -this.grip * freight.kickSpeed
      this.kickMs = freight.kickMs
      this.grip = 0
    }
    if (this.kickMs > 0) {
      this.kickMs -= ms
      return { vx: this.kick }
    }
    if (this.grip) return { vx: speed, vy: speed ? -freight.climbSpeed : freight.slipSpeed }
    return undefined
  }
}

export class Dispatch extends Climber {
  phase: 'ready' | 'reversed' | 'rolling' | 'caught' = 'ready'
  rolledMs = 0
  scanned = false
  secret = false
  constructor(readonly level: ParcelLevel) { super(level.platforms) }

  move(feet: Point, speed: number, jump: boolean, ms: number) {
    return this.climb(speed, jump, ms) ?? { vx: speed + this.belt(feet.x, feet.y) }
  }

  belt(x: number, y: number) {
    if (y !== this.level.spawn.y) return 0
    const belt = this.level.belts.find(b => x >= b.left && x <= b.right)
    return belt ? belt.speed * (belt.reversible && this.phase !== 'ready' ? -1 : 1) : 0
  }

  swat(feet: Point, facing: number) {
    const reverse = this.phase === 'ready'
    if (!reverse && this.phase !== 'reversed') return false
    const target = reverse ? this.level.lever : this.level.box
    const distance = (target.x - feet.x) * facing
    if (facing !== (reverse ? 1 : -1) || distance < 0 || distance > actions.punchReach ||
      Math.abs(feet.y - target.y) > 24) return false
    this.phase = reverse ? 'reversed' : 'rolling'
    return true
  }

  step(ms: number) {
    if (this.phase !== 'rolling') return
    this.rolledMs = Math.min(freight.rollMs, this.rolledMs + ms)
    if (this.rolledMs >= freight.rollMs) this.phase = 'caught'
  }

  hint(x: number, y: number) {
    if (x < 400) return this.scanned ? '红光下面要一直变扁' : '睡醒了？快逃出快递站！'
    if (x < 1280 || (x > 6760 && x < 7100)) return '按住猫饼躲红光'
    if (x < 2580) return '踩纸箱过水，留意升降'
    if (x < 3200) return '贴网跳，按住方向攀爬'
    if (x <= 4435 && y > 510) return '钻到另一边也能爬上去'
    if (x < 4550) {
      if (this.phase === 'ready') return '向右拍绿色开关'
      if (this.phase === 'reversed') return '绕到箱子右边，向左拍'
      return this.phase === 'rolling' ? '退货箱冲向扫描机！' : '327 件包裹全部退回！'
    }
    if (x < 5640) return this.secret ? '发现秘密仓 · 猫薄荷！' : '箱子底下飘出了叶子…'
    if (this.grip && x > 6300 && y <= 377) return '蹬墙跳！够到左侧鱼干'
    if (x < 6420) return this.grip ? '按跳跃蹬墙，松方向下滑' : '跳向抓网，按住向右爬'
    if (x <= 6760) return '落地前先变猫饼'
    return x < 8490 ? '等吊箱落低再跳' : '快递车上有罐头！'
  }
}
