import { Scene, Scenes } from 'phaser'
import { catBody, dropHeight } from '../config/game'
import { createCat } from '../entities/cat'
import { lounge, stool } from '../levels/lounge'

export class Lounge extends Scene {
  private cat!: ReturnType<typeof createCat>

  constructor() {
    super('lounge')
  }

  create() {
    const room = document.querySelector<HTMLElement>('#room')!
    const landing = document.querySelector<HTMLElement>('#landing')!
    const { width, height } = lounge.worldBounds
    this.add.image(0, 0, 'lounge').setOrigin(0).setDisplaySize(width, height)
    this.cat = createCat(this)

    for (const { id, x, y, width, height } of lounge.platforms) {
      if (id === stool.id) {
        this.add.ellipse(x + width / 2, y + height, width + 18, 18, 0x733b21, 0.24)
        this.add.image(x, y, id).setOrigin(0).setDisplaySize(width, height)
      }
      const surface = this.physics.add.staticBody(x, y, width, height)
      this.physics.add.collider(this.cat.body, surface, () => {
        if (!landing.textContent && this.cat.body.onFloor()) {
          landing.textContent = id === stool.id ? '橘猫已落在脚凳上' : '橘猫已落在地面上'
        }
      })
    }

    const stoolTop = { x: stool.x + stool.width / 2, y: stool.y }
    let target = lounge.spawn
    const drop = () => {
      landing.textContent = ''
      this.cat.body.reset(target.x - catBody.width / 2, target.y - dropHeight - catBody.height)
      this.cat.render()
    }
    drop()

    const controls = new AbortController()
    const options = { signal: controls.signal }
    room.hidden = false
    document.querySelector('#back')!.addEventListener('click', () => this.scene.start('home'), options)
    document.querySelector('#drop')!.addEventListener('click', () => {
      target = target === lounge.spawn ? stoolTop : lounge.spawn
      drop()
    }, options)

    this.bindPause(room, options)
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      controls.abort()
      room.hidden = true
      landing.textContent = ''
    })
  }

  private bindPause(room: HTMLElement, options: AddEventListenerOptions) {
    const pause = room.querySelector<HTMLElement>('#pause')!
    const toolbar = room.querySelector<HTMLElement>('.toolbar')!
    const suspend = () => {
      this.scene.pause()
      toolbar.inert = true
      pause.hidden = false
    }
    window.addEventListener('blur', suspend, options)
    this.game.events.on('portrait', suspend)
    this.events.once(Scenes.Events.SHUTDOWN, () => this.game.events.off('portrait', suspend))
    if (document.documentElement.dataset.view === 'portrait') suspend()
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspend()
    }, options)
    document.querySelector('#resume')!.addEventListener('click', () => {
      pause.hidden = true
      toolbar.inert = false
      this.scene.resume()
    }, options)
  }

  update() {
    this.cat.render()
  }
}
