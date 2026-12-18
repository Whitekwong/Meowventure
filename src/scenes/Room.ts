import { Checkout } from '../systems/checkout'
import { drawEnding } from '../entities/store'
import { DogWatch } from '../systems/dogWatch'
import { Prank } from '../systems/prank'
import { Laundry } from '../systems/laundry'
import { play, unlockSound } from '../systems/feedback'
import { Physics, Scene, Scenes } from 'phaser'
import { cats, type Cat } from '../config/cats'
import { actions, checkout, dropHeight, movement } from '../config/game'
import { createCat } from '../entities/cat'
import { drawRoom } from '../entities/room'
import { blockedAbove, lounge, type LevelDefinition, type Point } from '../levels/lounge'
import { visitorCount } from '../systems/catMood'
import { bindControls } from '../systems/controls'
import { buildCrimeReport } from '../systems/report'
import { inWater, waterPhase } from '../systems/water'
import { clock, RunState } from '../systems/run'

const strikeHint = '灯亮啦，向右出拳！'

function loungeHint(x: number, y: number, run: RunState) {
  if (!(run.prank instanceof Prank)) return ''
  if (x < 455) return '向右跳上脚凳'
  if (x < 1460 && y > 540) return '按住猫饼钻沙发'
  if (x < 780) return '跳上沙发，或钻到底下'
  if (x < 1420) return '越过扶手，去地毯'
  if (x < 1730) return run.checkpoint === lounge.checkpoint ? '地毯已点亮' : '落在地毯上'
  if (x < 1790 && y > 540) return '跳上矮凳'
  if (x < 2100) return '跳上茶几'
  if (x < 2530 && !run.prankDone) {
    if (run.prank.phase === 'missed') return '落空啦，等杯子复位'
    if (run.prank.phase === 'flying') return '接住呀！'
    if (y > 462) return '从小凳跳回茶几'
    if (x > lounge.prankItem.x) return '站在杯子左边'
    if (x < lounge.prankItem.x - actions.punchReach) return '靠近杯子，向右出拳'
    return run.prank.lit ? strikeHint : '等机器人亮灯'
  }
  if (x < 2660 && run.prankDone) return '捣蛋成功 · 移动杯架'
  if (x >= 2540 && x < 2730 && y === 516) return '从小凳右边起跳'
  if (x < 2950) return '小心！跳过水洼'
  if (x < 3300) return '踩书堆跳上餐车'
  return '碰到罐头就过关'
}

function kitchenHint(x: number, y: number, run: RunState) {
  if (run.level.id !== 'kitchen' || !(run.prank instanceof Prank)) return ''
  const { water, prankItem, checkpoint } = run.level
  if (x < 395) return '厨房滑滑梯 · 跳上面包箱'
  if (x < 950) return '踩着滑动餐盘跳过水槽'
  if (x < 1220 && !run.collectedIds.has('high')) return '在盘子上向上跳拿鱼干'
  if (x < 1650) return run.checkpoint === checkpoint ? '地毯已点亮' : '向右跳到地毯'
  if (x < 2020) return '踩饼干盒跳上料理台'
  if (x < 2430 && !run.prankDone) {
    if (run.prank.phase === 'missed') return '落空啦，等面粉袋复位'
    if (run.prank.phase === 'flying') return '面粉洒下来啦！'
    if (x > prankItem.x) return '站在面粉袋左边'
    if (x < prankItem.x - actions.punchReach || y > prankItem.y) return '靠近面粉袋，向右出拳'
    return run.prank.lit ? strikeHint : '等机器人亮灯'
  }
  if (x < 2480 && run.prankDone) return '捣蛋成功 · 面粉小画家'
  if (x < water.x + water.width) {
    const phase = waterPhase(water, run.elapsedMs)
    if (phase === 'on') return '等水停了再走'
    return phase === 'warning' ? '闪光啦，水要来了！' : '水停了，快通过'
  }
  if (x < 3540) return '踩点心盒跳上餐盘'
  return '跳上餐台拿罐头'
}

function balconyHint(x: number, y: number, run: RunState, facing: number,
  slides: Map<string, Physics.Arcade.Body>, surface?: string) {
  const task = run.prank
  if (!(task instanceof Laundry)) return ''
  if (x < 390) return '阳台晾猫日 · 跳上洗衣篮'
  // Leave room for a rising rack to travel while the cat is in the air.
  if (surface === 'blue' || surface === 'green') {
    const next = slides.get(surface === 'blue' ? 'gold' : 'red')!
    if (next.x - x > 168) return '走到衣架右侧'
    // A rising target can climb another 54px during reaction time and ascent.
    const safeRise = next.velocity.y < 0 ? 44 : 96
    return y - next.y <= safeRise ? '现在向右跳！' : '等两架靠近再跳'
  }
  if (x < 960) return '从篮子右侧跳上衣架'
  if (surface === 'gold' && !run.collectedIds.has('sky') && y <= 358) return '原地跳拿鱼干！'
  if (x < 1250 && !run.collectedIds.has('sky')) return '升高后原地跳拿鱼干'
  if (x < 1650) return run.checkpoint === run.level.checkpoint ? '地毯已点亮' : '跳到地毯上'
  if (x < 1900) return '把三只袜子拍进花盆'
  if (x < 2810) {
    if (run.prankDone && x > 2470) return '捣蛋成功 · 袜子种植家'
    if (y > 470) return '踩花盆跳上花架'
    const sock = task.target({ x, y }, facing)
    if (sock) return sock.facing === 1 ? '向右出拳！' : '向左出拳！'
    if (x < 2170) {
      if (task.pose(0).hanging && x <= task.level.socks[0]!.x) return '站在红袜左边，向右拍'
      return slides.get('middle')!.y >= 352 ? '现在向右跳！' : '等中间衣架降下来'
    }
    if (x < 2470) {
      if (!task.pose(1).hanging) return '向右跳到花架上'
      return x > task.level.socks[1]!.x || facing < 0 ? '站在黄袜左边，向右拍' : '等衣架升高再出拳'
    }
    return task.pose(2).hanging ? '站在蓝袜右边，向左拍' : '沿藤篮向右走'
  }
  if (x < 3340) return '踩衣架越过水池'
  return '等衣架升高，跳上窗台'
}

function gardenHint(x: number, y: number, run: RunState, facing: number) {
  const task = run.prank
  if (!(task instanceof DogWatch)) return ''
  const { guards: [pup, hound], yarn, water } = task.level
  if (task.noticeMs > 0) return '被发现啦！进箱按住猫饼'
  if (x < 375) return '纸箱花园 · 进箱按住猫饼'
  if (x > hound.x) {
    if (x < water.x) return y > 520 ? '跳上树桩' : '从右侧跳过水洼'
    return '踩小树桩跳上野餐桌'
  }
  if (x > pup.x) {
    if (task.phase === 'chasing') return '大黄狗追球去啦！'
    if (task.phase === 'caught') return '捣蛋成功 · 毛线驯犬师'
    if (task.canSwat({ x, y }, facing)) return '向右拍毛线球！'
    if (x < yarn.x) return '站在球左边，向右拍'
  }
  if (task.hiddenAt !== undefined) {
    return task.signal === 'sleep' ? '松开猫饼，快跑！' : '藏好啦，等它睡着'
  }
  if (task.boxAt({ x, y }) !== undefined) return '按住猫饼躲进纸箱'
  if (task.signal !== 'sleep') {
    if (x < pup.left || (x > pup.x && x < hound.left)) return '等狗睡着再出发'
    return task.signal === 'look' ? '快藏进纸箱！' : '要醒啦，快进箱'
  }
  if (x > pup.boxes.at(-1)! && x < pup.x) return '跑到地毯上！'
  if (x > hound.boxes.at(-1)!) return '快跑到树桩！'
  return '睡着了，跑向纸箱！'
}

function storeHint(x: number, y: number, run: RunState, facing: number) {
  const task = run.prank
  if (!(task instanceof Checkout)) return ''
  const { door, register, checkpoint, water } = task.level
  if (x < 458) return '夜间便利店 · 跳上牛奶箱'
  if (x < 720) return '从箱子右侧跳上零食架'
  if (x < 1100 && !run.collectedIds.has('high')) return '在零食架上原地跳'
  if (x < 1694) return '按住猫饼钻过货架'
  if (x < door.x - checkout.sensorRange) return run.checkpoint === checkpoint ? '地毯已点亮' : '走到感应门前'
  if (x < door.x + checkout.doorWidth) {
    if (task.open) return '绿灯亮啦，向右走！'
    return task.flat ? '松开猫饼，站起来' : '站在门前等绿灯'
  }
  if (x < 2420) return '跳上收银台'
  if (x < register.x + 100) {
    if (run.prankDone) return '捣蛋成功 · 尾巴收银员'
    if (task.phase === 'scanning') return '别动，正在扫尾巴！'
    if (task.aligned({ x, y }, facing)) return '站稳，向右拍收银机！'
    if (x > task.padX + checkout.padRadius) return '退到爪印左边再向右走'
    return '站到爪印上，面向右'
  }
  if (x < water.x + water.width) return '从台边跳过水洼'
  return '踩果汁箱跳上罐头架'
}

function setText(element: Element, text: string) {
  if (element.textContent !== text) element.textContent = text
}

export class Room extends Scene {
  constructor(private readonly level: LevelDefinition) {
    super(level.id)
  }

  create(player: { cat: Cat; name: string }) {
    const { level } = this
    const hint = { lounge: loungeHint, kitchen: kitchenHint, balcony: balconyHint, garden: gardenHint, store: storeHint }[level.id]
    const next = ({ lounge: 'kitchen', kitchen: 'balcony', balcony: 'garden', garden: 'store', store: null } as const)[level.id]
    const room = document.querySelector<HTMLElement>('#room')!
    const find = (selector: string) => room.querySelector<HTMLElement>(selector)!
    const landing = find('#landing')
    const position = room.querySelector<HTMLProgressElement>('#position')!
    const goal = find('#goal')
    const timer = find('#time')
    const count = find('#count')
    const paw = find('#mischief')
    const toolbar = find('.toolbar')
    const pause = find('#pause')
    const result = find('#result')
    const ending = find('#ending')
    room.setAttribute('aria-label', level.chapter)
    position.setAttribute('aria-label', { lounge: '客厅位置', kitchen: '厨房位置', balcony: '阳台位置', garden: '花园位置', store: '便利店位置' }[level.id])
    const socks = find('#socks')
    socks.hidden = level.id !== 'balcony'
    setText(find('.chapter'), level.chapter)
    find('#next').hidden = !next
    if (next) setText(find('#next'), '下一关 · ' + { kitchen: '厨房', balcony: '阳台', garden: '花园', store: '便利店' }[next])
    find('#again').classList.toggle('primary', !next)
    const world = this.physics.world
    const { width, height } = level.worldBounds
    world.setBounds(0, 0, width, height)
    position.max = width
    const cat = createCat(this, player.cat)
    setText(find('#player-name'), player.name)
    setText(find('#winner'), player.name)
    const { body } = cat
    const slides = new Map<string, Physics.Arcade.Body>()
    let surface: LevelDefinition['platforms'][number] | undefined
    let run: RunState
    let stayHidden = false

    for (const p of level.platforms) {
      let platform: Physics.Arcade.Body | Physics.Arcade.StaticBody
      if (p.slide) {
        // Arcade transfers the moving body's displacement to a standing rider.
        platform = this.physics.add.body(p.x, p.y, p.width, p.height)
        platform.setAllowGravity(false).setImmovable(true).setFrictionX(1)
        platform.checkCollision.down = platform.checkCollision.left = platform.checkCollision.right = false
        slides.set(p.id, platform)
      } else {
        platform = this.physics.add.staticBody(p.x, p.y, p.width, p.height)
      }
      this.physics.add.collider(body, platform, () => {
        if (Math.abs(body.bottom - platform.y) < 0.01 && body.onFloor()) surface = p
      })
    }

    const gate = level.id === 'store' ? this.physics.add.collider(body, this.physics.add.staticBody(
      level.door.x - checkout.doorWidth / 2, 0, checkout.doorWidth, level.door.y)) : undefined
    const renderRoom = drawRoom(this, level, slides, player.cat)
    const finale = level.id === 'store' ? drawEnding(this, player.cat) : undefined
    const controls = new AbortController()
    const options = { signal: controls.signal }
    const { input, reset } = bindControls(room, controls.signal)

    const refresh = () => {
      const x = body.center.x
      renderRoom(run, x)
      if (position.value !== x) position.value = x
      setText(timer, clock(run.elapsedMs))
      setText(count, `${run.collectedIds.size}/${level.fish.length}`)
      if (run.prank instanceof Laundry) setText(socks, `袜子 ${run.prank.count}/3`)
      const message = hint(x, body.bottom, run, cat.facing, slides, surface?.id)
      setText(goal, message)
      goal.classList.toggle('lit', message === strikeHint || (level.id === 'store' && message.endsWith('！')) ||
        (run.prank instanceof DogWatch && (run.prank.hiddenAt !== undefined ||
          message === '向右拍毛线球！' || message.startsWith('睡着了'))) || (level.id === 'balcony' && message.endsWith('！')))
      paw.classList.toggle('done', run.prankDone)
      room.classList.toggle('flat', cat.flat)
      room.dataset.mood = cat.mood
      room.dataset.visitors = String(visitorCount(run.falls))
    }
    const respawn = (mistake = false) => {
      stayHidden = false
      reset()
      surface = undefined
      landing.textContent = ''
      cat.reset(run.checkpoint.x, run.checkpoint.y - dropHeight, mistake)
      refresh()
    }
    const restart = () => {
      run = new RunState(level)
      for (const p of level.platforms) {
        if (p.slide) {
          const platform = slides.get(p.id)!
          platform.reset(p.x, p.y)
          platform.velocity[p.slide.axis ?? 'x'] = p.slide.speed
        }
      }
      toolbar.inert = false
      result.hidden = pause.hidden = ending.hidden = true
      finale?.hide()
      if (gate) gate.active = true
      world.resume()
      respawn()
    }

    const freeze = () => {
      reset(true)
      body.setVelocityX(0)
      toolbar.inert = true
      world.pause()
    }
    const showScore = () => {
      ending.hidden = true
      result.hidden = false
      find('#again').focus()
    }
    find('#score').addEventListener('click', showScore, options)
    const finish = () => {
      const record = run.finish()
      if (!record) return
      freeze()
      play('win')
      const stars = find('#stars')
      stars.setAttribute('aria-label', `${run.stars} 星`)
      stars.querySelectorAll('svg').forEach((star, i) => star.classList.toggle('earned', i < run.stars))
      setText(find('#summary'), `用时 ${timer.textContent}　鱼干 ${count.textContent}`)
      setText(find('#title'), run.prankDone ? '捣蛋成功 · ' + level.title : '捣蛋未完成 · 乖巧小猫')
      setText(find('#best'), `最佳 ${record.bestStars} 星　最快 ${clock(record.bestTimeMs)}`)
      const report = buildCrimeReport(run)
      const portrait = find('#result-portrait')
      portrait.style.setProperty('--cat-count', String(cats.length))
      portrait.style.backgroundPositionY = `${100 * player.cat.row / (cats.length - 1)}%`
      const stamp = find('#stamp')
      setText(stamp, report.stamp)
      stamp.className = run.prankDone ? 'prank' : run.stars >= 2 ? 'fish' : 'clean'
      setText(find('#loss'), report.lossText)
      setText(find('#pressure'), report.pressureText)
      setText(find('#falls'), report.fallsText)
      setText(find('#mood'), report.mood)
      setText(find('#crime-note'), report.crimeNote)
      if (finale) {
        finale.show()
        ending.hidden = false
        find('#score').focus()
      } else showScore()
    }

    const visit = (feet: Point, ms: number) => {
      const { checkpoint, goal } = level
      const spotted = run.prank instanceof DogWatch && run.prank.observe(feet, cat.flat, ms)
      if (spotted || inWater(level, feet, run.elapsedMs)) {
        play(spotted ? 'bark' : 'splash')
        run.falls++
        respawn(true)
        return
      }
      if (surface && feet.y === checkpoint.y && Math.abs(feet.x - checkpoint.x) <= 170) {
        run.checkpoint = checkpoint
      }
      const touches = (point: Point, radius: number) => body.left <= point.x + radius &&
        body.right >= point.x - radius && body.top <= point.y + radius && body.bottom >= point.y - radius
      for (const fish of level.fish) {
        if (!run.collectedIds.has(fish.id) && touches(fish, actions.fishRadius)) {
          run.collectedIds.add(fish.id)
          play('fish')
        }
      }
      refresh()
      if (touches({ x: goal.x, y: goal.y - 44 }, 43)) finish()
    }

    const step = (seconds: number) => {
      if (world.isPaused || run.finished) return
      const ms = seconds * 1000
      run.elapsedMs += ms
      for (const p of level.platforms) {
        if (!p.slide) continue
        const platform = slides.get(p.id)!
        const axis = p.slide.axis ?? 'x'
        const speed = platform.velocity[axis]
        if ((platform[axis] - p[axis]) * Math.sign(speed) >= p.slide.range - 1e-6) {
          platform.velocity[axis] = -speed
          // Match the new lift velocity before gravity acts on the next step.
          if (surface === p && axis === 'y') body.setVelocityY(-speed)
        }
      }
      body.updateCenter()
      const feet = { x: body.center.x, y: body.bottom }
      // Pausing clears all input. Give the player time to leave cover deliberately.
      if (stayHidden && (input.active('left') || input.active('right') || input.active('flatten') ||
        input.active('jump') || input.active('punch'))) stayHidden = false
      cat.setFlat(stayHidden || input.active('flatten') || (cat.flat && blockedAbove(feet, level.platforms)))
      const { speed, jump, punch } = input.step(!!surface, ms, cat.flat)
      cat.turn(speed)
      body.setVelocityX(speed)
      if (jump) {
        body.setVelocityY(-movement.jumpSpeed)
        play('jump')
      }
      if (gate && run.prank instanceof Checkout) {
        run.prank.observe(feet, cat.flat, cat.facing, ms)
        gate.active = !run.prank.open
      }
      if (punch && cat.punch()) {
        run.prank.swat(feet, cat.facing)
        play('punch')
      }
      const done = run.prankDone
      run.prank.step(ms)
      if (!done && run.prankDone) play('success')
      const standing = !!surface && !jump
      const hasInput = input.active('left') || input.active('right') || input.active('jump') ||
        input.active('punch') || input.active('flatten') || jump || punch
      setText(landing, standing ? `${player.name}已落在${surface!.label}上` : '')
      cat.render(ms, standing, hasInput, run.collectedIds.size)
      visit(feet, ms)
      surface = undefined
    }

    restart()
    room.hidden = false
    world.on(Physics.Arcade.Events.WORLD_STEP, step)
    const suspend = () => {
      if (run.finished || world.isPaused) return
      stayHidden = run.prank instanceof DogWatch && run.prank.hiddenAt !== undefined
      freeze()
      pause.hidden = false
    }
    const home = () => this.scene.start('home')
    find('#back').addEventListener('click', home, options)
    find('#home-again').addEventListener('click', home, options)
    find('#retry').addEventListener('click', restart, options)
    if (next) find('#next').addEventListener('click', () => this.scene.start(next, player), options)
    find('#again').addEventListener('click', restart, options)
    find('#suspend').addEventListener('click', suspend, options)
    find('#resume').addEventListener('click', () => {
      unlockSound()
      reset()
      pause.hidden = true
      toolbar.inert = false
      world.resume()
    }, options)
    window.addEventListener('blur', suspend, options)
    window.addEventListener('pagehide', suspend, options)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspend()
    }, options)
    this.game.events.on('portrait', suspend)
    if (document.documentElement.dataset.view === 'portrait') suspend()
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('portrait', suspend)
      world.off(Physics.Arcade.Events.WORLD_STEP, step)
      controls.abort()
      reset()
      room.hidden = true
      delete room.dataset.mood
      delete room.dataset.visitors
      landing.textContent = ''
    })
  }
}
