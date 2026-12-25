import { actions } from '../config/game'
import type { Point, SudsLevel } from '../levels/lounge'
import { wash } from '../levels/suds'
import { Climber } from './dispatch'

type Platform = SudsLevel['platforms'][number]

export class Bubble {
  age = 0
  constructor(readonly lift: number) {}

  get popped() { return this.age >= wash.lifeMs }

  // The first landing starts the clock. Leaving or landing again cannot extend it.
  step(ms: number, standing: boolean) {
    if (standing || this.age) this.age += ms
    if (this.age >= wash.lifeMs + wash.refillMs) this.age = 0
    if (!this.age || this.popped) return 0
    if (this.age <= wash.riseMs) return -1000 * this.lift / wash.riseMs
    return this.lift * 350 / (wash.lifeMs - wash.riseMs)
  }
}

export class WashCycle extends Climber {
  phase: 'ready' | 'spinning' | 'caught' = 'ready'
  foamMs = 0
  tipped = new Set<string>()
  chain = new Set<string>()
  gold = false
  bubbles = new Map<string, Bubble>()
  private glide = 0

  constructor(readonly level: SudsLevel) {
    super(level.platforms)
    for (const p of level.platforms) if (p.lift) this.bubbles.set(p.id, new Bubble(p.lift))
  }

  land(p: Platform) {
    if (p.lift) this.chain.add(p.id)
    else this.chain.clear()
    if (this.chain.size >= wash.chain) this.gold = true
  }

  override detach() {
    super.detach()
    this.chain.clear()
    this.glide = 0
  }

  move(feet: Point, speed: number, jump: boolean, ms: number, flat = false) {
    const climb = this.climb(speed, jump, ms)
    if (climb) return climb
    const { x, y } = feet
    if (x >= wash.wetLeft && x <= wash.wetRight) {
      if (y === this.level.spawn.y) {
        const target = flat ? speed : Math.sign(speed) * wash.glide
        const delta = (speed ? wash.acceleration : wash.drag) * ms / 1000
        if (!this.glide) this.glide = speed
        this.glide += Math.max(-delta, Math.min(delta, target - this.glide))
      }
      return { vx: this.glide || speed }
    }
    this.glide = 0
    if (x >= wash.fanLeft && x < wash.fanRight) return { vx: speed - (flat ? wash.flatGust : wash.gust) }
    if (x >= wash.fanRight && x < wash.towel && !flat && y < this.level.spawn.y) {
      return { vx: speed + wash.tailwind }
    }
    return { vx: speed }
  }

  swat(feet: Point, facing: number) {
    if (this.phase !== 'ready') return false
    const near = (p: Point) => {
      const dx = (p.x - feet.x) * facing
      return dx >= 0 && dx <= actions.punchReach && Math.abs(feet.y - p.y) <= 24
    }
    const bottle = this.level.bottles.find(b => !this.tipped.has(b.id) && near(b))
    if (bottle) this.tipped.add(bottle.id)
    else if (this.tipped.size === this.level.bottles.length && near(this.level.washer)) this.phase = 'spinning'
    else return false
    return true
  }

  step(ms: number) {
    if (this.phase !== 'spinning') return
    this.foamMs = Math.min(wash.foamMs, this.foamMs + ms)
    if (this.foamMs >= wash.foamMs) this.phase = 'caught'
  }

  hint(x: number, y: number) {
    if (x < 880) return y < 440 ? '趁泡泡没破，往右跳！' : '跳上大泡泡，松方向等它升高'
    if (x < 1410) return y > 400 ? '向左跳，抓住绿毛巾折返' : '对准爪印拍倒洗涤剂'
    if (x < 3040) return this.gold ? '金爪到手！' : '连踩五泡得金爪 · ' + this.chain.size + '/5'
    if (x < 4370) return '湿地加速，到黄线起跳'
    if (x < 5120) return '跳上衣篮，找柠檬香'
    if (x < wash.fanLeft && y > 500) return '向左跳抓毛巾，或变扁顶风走'
    if (x < wash.fanRight) return '逆风走不动？按住猫饼'
    if (x < wash.towel) return '松开猫饼，向右跳抓住浴巾'
    if (x < 6980) return '浴巾上有薄荷香'
    if (x < 7800) {
      if (this.phase === 'caught') return '泡沫淹没洗衣店！'
      if (this.phase === 'spinning') return '三种香味正在混合…'
      const missing = this.level.bottles.find(b => !this.tipped.has(b.id))
      return missing ? '还差' + missing.scent + '香 · 也可直接离开' : '拍绿色按钮启动洗衣机'
    }
    return x < 8590 ? '踩两颗泡泡跳过漂洗池' : '取衣台上有罐头！'
  }
}
