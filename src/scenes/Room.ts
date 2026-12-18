import { play, unlockSound } from '../systems/feedback'
import { Physics, Scene, Scenes } from 'phaser'
import type { Cat } from '../config/cats'
import { actions, dropHeight, movement } from '../config/game'
import { createCat } from '../entities/cat'
import { drawRoom } from '../entities/room'
import { blockedAbove, lounge, type LevelDefinition, type Point } from '../levels/lounge'
import { bindControls } from '../systems/controls'
import { inWater, waterPhase } from '../systems/water'
import { clock, RunState } from '../systems/run'

const strikeHint = '灯亮啦，向右出拳！'

function loungeHint(x: number, y: number, run: RunState) {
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

function setText(element: Element, text: string) {
  if (element.textContent !== text) element.textContent = text
}

export class Room extends Scene {
  constructor(private readonly level: LevelDefinition) {
    super(level.id)
  }

  create(player: { cat: Cat; name: string }) {
    const { level } = this
    const kitchen = level.id === 'kitchen'
    const hint = kitchen ? kitchenHint : loungeHint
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
    room.setAttribute('aria-label', level.chapter)
    position.setAttribute('aria-label', kitchen ? '厨房位置' : '客厅位置')
    setText(find('.chapter'), level.chapter)
    find('#next').hidden = kitchen
    find('#again').classList.toggle('primary', kitchen)
    const world = this.physics.world
    const { width, height } = level.worldBounds
    world.setBounds(0, 0, width, height)
    position.max = width
    const cat = createCat(this, player.cat)
    setText(find('#player-name'), player.name)
    setText(find('#winner'), player.name)
    const { body } = cat
    const slides = new Map<string, Physics.Arcade.Body>()
    let surface = ''
    let run: RunState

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
        if (body.bottom === p.y && body.onFloor()) surface = p.label
      })
    }

    const renderRoom = drawRoom(this, level, slides)
    const controls = new AbortController()
    const options = { signal: controls.signal }
    const { input, reset } = bindControls(room, controls.signal)

    const refresh = () => {
      const x = body.center.x
      renderRoom(run, x)
      if (position.value !== x) position.value = x
      setText(timer, clock(run.elapsedMs))
      setText(count, `${run.collectedIds.size}/${level.fish.length}`)
      const message = hint(x, body.bottom, run)
      setText(goal, message)
      goal.classList.toggle('lit', message === strikeHint)
      paw.classList.toggle('done', run.prankDone)
      room.classList.toggle('flat', cat.flat)
    }
    const respawn = () => {
      reset()
      surface = ''
      landing.textContent = ''
      cat.reset(run.checkpoint.x, run.checkpoint.y - dropHeight)
      refresh()
    }
    const restart = () => {
      run = new RunState(level)
      for (const p of level.platforms) {
        if (p.slide) {
          const dish = slides.get(p.id)!
          dish.reset(p.x, p.y)
          dish.setVelocityX(p.slide.speed)
        }
      }
      toolbar.inert = false
      result.hidden = pause.hidden = true
      world.resume()
      respawn()
    }

    const freeze = () => {
      reset(true)
      body.setVelocityX(0)
      toolbar.inert = true
      world.pause()
    }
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
      result.hidden = false
      find('#again').focus()
    }

    const visit = (feet: Point) => {
      const { checkpoint, goal } = level
      if (inWater(level, feet, run.elapsedMs)) {
        play('splash')
        run.falls++
        respawn()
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
        const dish = slides.get(p.id)!
        if ((dish.x - p.x) * Math.sign(dish.velocity.x) >= p.slide.range) {
          dish.setVelocityX(-dish.velocity.x)
        }
      }
      body.updateCenter()
      const feet = { x: body.center.x, y: body.bottom }
      cat.setFlat(input.active('flatten') || (cat.flat && blockedAbove(feet, level.platforms)))
      const { speed, jump, punch } = input.step(!!surface, ms, cat.flat)
      cat.turn(speed)
      body.setVelocityX(speed)
      if (jump) {
        body.setVelocityY(-movement.jumpSpeed)
        play('jump')
      }
      if (punch && cat.punch()) {
        run.prank.swat(feet, cat.facing)
        play('punch')
      }
      const done = run.prankDone
      run.prank.step(ms)
      if (!done && run.prankDone) play('success')
      const standing = !!surface && !jump
      setText(landing, standing ? `${player.name}已落在${surface}上` : '')
      cat.render(ms, standing)
      visit(feet)
      surface = ''
    }

    restart()
    room.hidden = false
    world.on(Physics.Arcade.Events.WORLD_STEP, step)
    const suspend = () => {
      if (run.finished || world.isPaused) return
      freeze()
      pause.hidden = false
    }
    const home = () => this.scene.start('home')
    find('#back').addEventListener('click', home, options)
    find('#home-again').addEventListener('click', home, options)
    find('#retry').addEventListener('click', restart, options)
    find('#next').addEventListener('click', () => this.scene.start('kitchen', player), options)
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
      landing.textContent = ''
    })
  }
}
