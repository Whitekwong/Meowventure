import { clearChallenge, readChallenge, scoreText, type Challenge } from '../systems/challenge'
import { play, resumeMusic, setMusic, setMusicDucked, unlockSound } from '../systems/feedback'
import { balconyUnlocked, gardenUnlocked, kitchenUnlocked, storeUnlocked } from '../systems/run'
import { Scene, Scenes } from 'phaser'
import { cats, nameLimit } from '../config/cats'
import { loadProfile, nameCharacters } from '../systems/catProfile'

export class Home extends Scene {
  private readonly profile = loadProfile()

  constructor() {
    super('home')
  }

  preload() {
    if (this.textures.exists('home')) return
    this.load.setPath('./assets/')
    this.load.image('home', 'backgrounds/home.webp')
    this.load.image('lounge', 'backgrounds/lounge.webp')
    this.load.image('kitchen', 'backgrounds/kitchen.webp')
    this.load.svg('store', 'backgrounds/store.svg')
    this.load.svg('goods', 'props/store.svg')
    this.load.svg('garden', 'backgrounds/garden.svg')
    this.load.svg('outdoors', 'props/garden.svg')
    this.load.svg('balcony', 'backgrounds/balcony.svg')
    this.load.svg('laundry', 'props/balcony.svg')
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
    const choices = home.querySelector<HTMLElement>('#breeds')!
    const name = home.querySelector<HTMLInputElement>('#cat-name')!
    const counter = home.querySelector<HTMLElement>('#name-count')!
    const start = home.querySelector<HTMLButtonElement>('#start')!
    const { profile } = this
    setMusicDucked(false)
    setMusic('home')
    resumeMusic()
    this.add.image(0, 0, 'home').setOrigin(0).setDisplaySize(this.scale.width, this.scale.height)
    document.querySelector<HTMLElement>('#loading')!.hidden = true

    const showName = () => {
      name.value = profile.name
      counter.textContent = `${nameCharacters(name.value).length}/${nameLimit}`
    }
    choices.style.setProperty('--cat-count', String(cats.length))
    choices.replaceChildren(...cats.map(cat => {
      const label = document.createElement('label')
      const radio = document.createElement('input')
      radio.type = 'radio'
      radio.name = 'breed'
      radio.value = cat.id
      radio.checked = cat === profile.selected
      radio.onchange = () => {
        unlockSound()
        profile.select(cat)
        showName()
      }
      const portrait = document.createElement('span')
      portrait.className = 'portrait'
      portrait.style.backgroundPositionY = `${100 * cat.row / (cats.length - 1)}%`
      label.append(radio, portrait, cat.label)
      return label
    }))
    showName()
    const rename = () => {
      const characters = nameCharacters(name.value.trimStart())
      const value = characters.join('')
      counter.textContent = `${characters.length}/${nameLimit}`
      if (name.value !== value) name.value = value
      profile.rename(value)
    }
    name.oninput = event => {
      if (!(event instanceof InputEvent && event.isComposing)) rename()
    }
    name.addEventListener('compositionend', rename)
    name.onblur = showName
    name.onkeydown = event => {
      if (event.key === 'Enter' && !event.isComposing) name.blur()
    }
    home.hidden = false
    const kitchen = document.querySelector<HTMLButtonElement>('#kitchen')!
    const balcony = home.querySelector<HTMLButtonElement>('#balcony')!
    const garden = document.querySelector<HTMLButtonElement>('#garden')!
    const store = home.querySelector<HTMLButtonElement>('#store')!
    const params = new URLSearchParams(location.search)
    const preview = params.get('level')
    const challenge = readChallenge(params)
    const invite = home.querySelector<HTMLElement>('#invite')!
    const accept = home.querySelector<HTMLButtonElement>('#accept')!
    const decline = home.querySelector<HTMLButtonElement>('#decline')!
    const chapters = home.querySelector<HTMLElement>('.chapters')!
    invite.hidden = !params.has('challenge')
    start.hidden = chapters.hidden = !invite.hidden
    accept.hidden = !challenge
    if (!invite.hidden) {
      invite.querySelector('#invite-level')!.textContent = challenge?.level.chapter ?? '挑战链接无效或版本不兼容'
      invite.querySelector('#invite-score')!.textContent = challenge ? '好友 ' + scoreText(challenge) : ''
      decline.onclick = () => {
        clearChallenge()
        invite.hidden = true
        start.hidden = chapters.hidden = false
        start.focus()
      }
    }
    store.hidden = !storeUnlocked() && preview !== '5'
    garden.hidden = !gardenUnlocked() && preview !== '4'
    balcony.hidden = !balconyUnlocked() && preview !== '3'
    const featured = preview === '3' ? balcony : preview === '4' ? garden :
      !store.hidden ? store : !garden.hidden ? garden : balcony
    for (const button of [balcony, garden, store]) button.classList.toggle('primary', button === featured)
    kitchen.hidden = !kitchenUnlocked()
    const enter = (id: Challenge['level']['id'], target?: Challenge) => {
      name.blur()
      setMusic(id)
      unlockSound()
      play('start')
      this.scene.start(id, { challenge: target, cat: profile.selected, name: profile.name || profile.selected.label })
    }
    if (challenge) accept.onclick = () => enter(challenge.level.id, challenge)
    start.onclick = () => enter('lounge')
    kitchen.onclick = () => enter('kitchen')
    store.onclick = () => enter('store')
    garden.onclick = () => enter('garden')
    balcony.onclick = () => enter('balcony')
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      home.hidden = true
      accept.onclick = decline.onclick = null
      start.onclick = kitchen.onclick = balcony.onclick = garden.onclick = store.onclick = null
      choices.replaceChildren()
      name.removeEventListener('compositionend', rename)
      name.oninput = name.onkeydown = name.onblur = null
    })
  }
}
