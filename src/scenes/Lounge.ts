import { play, unlockSound } from '../systems/feedback'
import { Physics, Scene, Scenes } from 'phaser'
import { actions, dropHeight, movement } from '../config/game'
import { createCat } from '../entities/cat'
import { drawRoom } from '../entities/room'
import { blockedAbove, lounge, type Point } from '../levels/lounge'
import { bindControls } from '../systems/controls'
import { clock, RunState } from '../systems/run'

const strikeHint = '灯亮啦，向右出拳！'

function hint(x: number, y: number, run: RunState) {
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
    if (x > lounge.cup.x) return '站在杯子左边'
    if (x < lounge.cup.x - actions.punchReach) return '靠近杯子，向右出拳'
    return run.prank.lit ? strikeHint : '等机器人亮灯'
  }
  if (x < 2660 && run.prankDone) return '捣蛋成功 · 移动杯架'
  if (x >= 2540 && x < 2730 && y === 516) return '从小凳右边起跳'
  if (x < 2950) return '小心！跳过水洼'
  if (x < 3300) return '踩书堆跳上餐车'
  return '碰到罐头就过关'
}

function setText(element: Element, text: string) {
  if (element.textContent !== text) element.textContent = text
}

export class Lounge extends Scene {
  constructor() {
    super('lounge')
  }

  create() {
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
    const world = this.physics.world
    const { width, height } = lounge.worldBounds
    world.setBounds(0, 0, width, height)
    position.max = width
    const cat = createCat(this)
    const { body } = cat
    const renderRoom = drawRoom(this)
    let surface = ''
    let run: RunState

    for (const p of lounge.platforms) {
      const platform = this.physics.add.staticBody(p.x, p.y, p.width, p.height)
      this.physics.add.collider(body, platform, () => {
        if (body.bottom === p.y && body.onFloor()) surface = p.label
      })
    }

    const controls = new AbortController()
    const options = { signal: controls.signal }
    const { input, reset } = bindControls(room, controls.signal)

    const refresh = () => {
      const x = body.center.x
      renderRoom(run, x)
      if (position.value !== x) position.value = x
      setText(timer, clock(run.elapsedMs))
      setText(count, `${run.collectedIds.size}/${lounge.fish.length}`)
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
      run = new RunState()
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
      setText(find('#title'), run.prankDone ? '捣蛋成功 · 移动杯架' : '捣蛋未完成 · 乖巧小猫')
      setText(find('#best'), `最佳 ${record.bestStars} 星　最快 ${clock(record.bestTimeMs)}`)
      result.hidden = false
      find('#again').focus()
    }

    const visit = (feet: Point) => {
      const { water, checkpoint, goal } = lounge
      if (feet.y >= water.y && feet.x >= water.x && feet.x <= water.x + water.width) {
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
      for (const fish of lounge.fish) {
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
      const feet = { x: body.center.x, y: body.bottom }
      cat.setFlat(input.active('flatten') || (cat.flat && blockedAbove(feet, lounge.platforms)))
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
      setText(landing, standing ? `橘猫已落在${surface}上` : '')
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
