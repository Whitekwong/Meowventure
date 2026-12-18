import { unlockSound, play } from '../systems/feedback'
import { kitchenUnlocked } from '../systems/run'
import { Scene, Scenes } from 'phaser'

export class Home extends Scene {
  constructor() {
    super('home')
  }

  preload() {
    if (this.textures.exists('home')) return
    this.load.setPath('./assets/')
    this.load.image('home', 'backgrounds/home.webp')
    this.load.image('lounge', 'backgrounds/lounge.webp')
    this.load.image('kitchen', 'backgrounds/kitchen.webp')
    this.load.svg('cookware', 'props/kitchen.svg')
    this.load.svg('signs', 'props/signs.svg')
    this.load.svg('cat', 'characters/cat-parts.svg')
    this.load.svg('stool', 'props/stool.svg')
    this.load.svg('props', 'props/lounge.svg')
    this.load.svg('sofa', 'props/sofa.svg')
    this.load.once('loaderror', () => {
      document.querySelector('#loading')!.textContent = '资源加载失败，请刷新重试'
    })
  }

  create() {
    if (this.load.totalFailed) return
    const signs = this.textures.get('signs')
    if (!signs.has('flag')) {
      signs.add('flag', 0, 0, 0, 96, 144)
      signs.add('warning', 0, 104, 0, 86, 74)
      signs.add('swipe', 0, 110, 79, 110, 65)
    }
    const home = document.querySelector<HTMLElement>('#home')!
    const start = document.querySelector<HTMLButtonElement>('#start')!
    this.add.image(0, 0, 'home').setOrigin(0).setDisplaySize(this.scale.width, this.scale.height)
    document.querySelector<HTMLElement>('#loading')!.hidden = true
    home.hidden = false
    const kitchen = document.querySelector<HTMLButtonElement>('#kitchen')!
    kitchen.hidden = !kitchenUnlocked()
    const enter = (id: string) => {
      unlockSound()
      play('start')
      this.scene.start(id)
    }
    start.onclick = () => enter('lounge')
    kitchen.onclick = () => enter('kitchen')
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      home.hidden = true
      start.onclick = kitchen.onclick = null
    })
  }
}
