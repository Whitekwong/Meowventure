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
    this.load.svg('cat', 'characters/cat-parts.svg')
    this.load.svg('stool', 'props/stool.svg')
    this.load.svg('cabinet', 'props/cabinet.svg')
    this.load.svg('sofa', 'props/sofa.svg')
    this.load.once('loaderror', () => {
      document.querySelector('#loading')!.textContent = '资源加载失败，请刷新重试'
    })
  }

  create() {
    if (this.load.totalFailed) return
    const home = document.querySelector<HTMLElement>('#home')!
    const start = document.querySelector<HTMLButtonElement>('#start')!
    this.add.image(0, 0, 'home').setOrigin(0).setDisplaySize(this.scale.width, this.scale.height)
    document.querySelector<HTMLElement>('#loading')!.hidden = true
    home.hidden = false
    start.onclick = () => this.scene.start('lounge')
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      home.hidden = true
      start.onclick = null
    })
  }
}
