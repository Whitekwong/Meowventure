import { Physics, Scene, Scenes } from 'phaser'
import { dropHeight, movement } from '../config/game'
import { createCat } from '../entities/cat'
import { lounge } from '../levels/lounge'
import { bindControls } from '../systems/controls'

export class Lounge extends Scene {
  constructor() {
    super('lounge')
  }

  create() {
    const room = document.querySelector<HTMLElement>('#room')!
    const landing = room.querySelector<HTMLElement>('#landing')!
    const goal = room.querySelector<HTMLElement>('#goal')!
    const paws = room.querySelectorAll('#steps svg')
    const { width, height } = lounge.worldBounds
    this.add.image(0, 0, 'lounge').setOrigin(0).setDisplaySize(width, height)
    const cat = createCat(this)
    const { body } = cat
    let surfaceIndex = -1
    let highest = 0

    lounge.platforms.forEach(({ id, x, y, width, height }, index) => {
      if (id !== 'floor') {
        this.add.ellipse(x + width / 2, y + height, width + 18, 18, 0x733b21, 0.24)
        this.add.image(x, y, id).setOrigin(0).setDisplaySize(width, height)
      }
      const surface = this.physics.add.staticBody(x, y, width, height)
      this.physics.add.collider(body, surface, () => {
        // A side collision cannot grant a jump or count as reaching a step.
        if (body.bottom === y && body.onFloor()) surfaceIndex = index
      })
    })

    const controls = new AbortController()
    const options = { signal: controls.signal }
    const { input, reset } = bindControls(room, controls.signal)
    const restart = () => {
      reset()
      highest = 0
      goal.textContent = '跳上沙发'
      paws.forEach(paw => paw.classList.remove('reached'))
      landing.textContent = ''
      cat.reset(lounge.spawn.x, lounge.spawn.y - dropHeight)
    }
    restart()
    room.hidden = false

    const step = (seconds: number) => {
      const platform = lounge.platforms[surfaceIndex]
      const { speed, jump } = input.step(!!platform, seconds * 1000)
      body.setVelocityX(speed)
      if (jump) body.setVelocityY(-movement.jumpSpeed)
      const standing = !!platform && !jump
      const message = standing ? `橘猫已落在${platform.label}上` : ''
      if (landing.textContent !== message) landing.textContent = message
      if (platform && surfaceIndex > highest) {
        highest = surfaceIndex
        paws[highest - 1]?.classList.add('reached')
        if (highest === paws.length) goal.textContent = '练习完成'
      }
      cat.render(seconds * 1000, standing)
      surfaceIndex = -1
    }
    const world = this.physics.world
    world.on(Physics.Arcade.Events.WORLD_STEP, step)
    room.querySelector('#back')!.addEventListener('click', () => this.scene.start('home'), options)
    room.querySelector('#retry')!.addEventListener('click', restart, options)
    this.bindPause(room, options, paused => {
      reset(paused)
      body.setVelocityX(0)
    })
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      world.off(Physics.Arcade.Events.WORLD_STEP, step)
      controls.abort()
      reset()
      room.hidden = true
      landing.textContent = ''
    })
  }

  private bindPause(room: HTMLElement, options: AddEventListenerOptions, clear: (paused: boolean) => void) {
    const pause = room.querySelector<HTMLElement>('#pause')!
    const toolbar = room.querySelector<HTMLElement>('.toolbar')!
    const suspend = () => {
      clear(true)
      this.scene.pause()
      toolbar.inert = true
      pause.hidden = false
    }
    window.addEventListener('blur', suspend, options)
    window.addEventListener('pagehide', suspend, options)
    this.game.events.on('portrait', suspend)
    this.events.once(Scenes.Events.SHUTDOWN, () => this.game.events.off('portrait', suspend))
    if (document.documentElement.dataset.view === 'portrait') suspend()
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspend()
    }, options)
    room.querySelector('#resume')!.addEventListener('click', () => {
      clear(false)
      pause.hidden = true
      toolbar.inert = false
      this.scene.resume()
    }, options)
  }
}
