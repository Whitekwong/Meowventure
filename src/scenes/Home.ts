import { bindGallery } from './gallery'
import { bindCenter } from './center'
import { showCat } from './standings'
import { book } from '../systems/challengeBook'
import { modeTitle, newRace, readInvite, route, syncEnabled, total, type Mode, type Race, type Ticket } from '../systems/tournament'
import { clearChallenge, scoreText, verdict } from '../systems/challenge'
import { play, resumeMusic, setMusic, setMusicDucked, unlockSound } from '../systems/feedback'
import { career } from '../systems/career'
import { bindCareer } from './career'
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
    this.load.svg('suds', 'backgrounds/suds.svg')
    this.load.svg('wash', 'props/suds.svg')
    this.load.svg('parcel', 'backgrounds/parcel.svg')
    this.load.svg('freight', 'props/parcel.svg')
    this.load.svg('dispatch', 'props/dispatch.svg')
    this.load.svg('christmas', 'backgrounds/christmas.svg')
    this.load.svg('festive', 'props/christmas.svg')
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
    const suds = home.querySelector<HTMLButtonElement>('#suds')!
    const parcel = home.querySelector<HTMLButtonElement>('#parcel')!
    const params = new URLSearchParams(location.search)
    const preview = params.get('level')
    const challenge = readInvite(params)
    const invite = home.querySelector<HTMLElement>('#invite')!
    const accept = home.querySelector<HTMLButtonElement>('#accept')!
    const decline = home.querySelector<HTMLButtonElement>('#decline')!
    const chapters = home.querySelector<HTMLElement>('.chapters')!
    invite.hidden = !params.has('challenge')
    const center = home.querySelector<HTMLElement>('#open-center')!
    start.hidden = chapters.hidden = center.hidden = !invite.hidden
    accept.hidden = !challenge
    const autoReturn = syncEnabled && challenge?.id.length === 32
    const hidePlayer = invite.querySelector<HTMLInputElement>('#hide-player')!
    hidePlayer.checked = false
    invite.querySelector<HTMLElement>('#return-choice')!.hidden = !autoReturn
    if (!invite.hidden) {
      const title = invite.querySelector<HTMLElement>('#inviter')!
      if (challenge?.by) showCat(title, challenge.by)
      else title.textContent = '好友挑战'
      const mine = challenge && book.receive(challenge)
      invite.querySelector('#invite-level')!.textContent = challenge ? modeTitle(challenge.mode) : '挑战链接无效或版本不兼容'
      invite.querySelector('#invite-score')!.textContent = challenge ? '好友 ' + scoreText(total(challenge.scores)) : ''
      invite.querySelector('#invite-note')!.textContent = mine && challenge ?
        verdict(total(mine.scores), total(challenge.scores)) + ' · 已记入挑战中心' :
        challenge?.mode === 'all' ? '先比总星数，再比总用时。重试累计用时。' : '星多者胜，同星比谁更快。挑战不影响冒险进度。'
      accept.textContent = mine ? '再战一场' : '接受挑战'
      decline.textContent = mine ? '查看战绩' : '普通冒险'
      decline.onclick = () => {
        clearChallenge()
        invite.hidden = true
        start.hidden = chapters.hidden = center.hidden = false
        if (mine) center.click()
        else start.focus()
      }
    }
    const progress = career()
    suds.hidden = !progress.unlocked('suds') && preview !== '7'
    parcel.hidden = !progress.unlocked('parcel') && preview !== '6'
    store.hidden = !progress.unlocked('store') && preview !== '5'
    garden.hidden = !progress.unlocked('garden') && preview !== '4'
    balcony.hidden = !progress.unlocked('balcony') && preview !== '3'
    const featured = preview === '7' || (!preview && !suds.hidden) ? suds :
      preview === '6' || (!preview && !parcel.hidden) ? parcel : preview === '3' ? balcony : preview === '4' ? garden :
      !store.hidden ? store : !garden.hidden ? garden : balcony
    for (const button of [balcony, garden, store, parcel, suds]) button.classList.toggle('primary', button === featured)
    kitchen.hidden = !progress.unlocked('kitchen')
    const enter = (id: Exclude<Mode, 'all'> | 'christmas' | 'parcel' | 'suds', race?: Race) => {
      name.blur()
      setMusic(id === 'suds' ? 'balcony' : id === 'parcel' ? 'garden' : id === 'christmas' ? 'ending' : id)
      unlockSound()
      play('start')
      const cat = cats.find(c => c.id === race?.by.cat) ?? profile.selected
      this.scene.start(id, { race, cat, name: race?.by.name ?? (profile.name || cat.label) })
    }
    const begin = (mode: Mode, target?: Ticket, resume?: Race) => {
      if (mode === 'all' && book.resume && !resume && !confirm('已有未完成的五关赛，确定覆盖进度重新开始吗？')) return
      const by = { cat: profile.selected.id, name: profile.name || profile.selected.label }
      const race = resume ?? newRace(mode, by, target)
      if (!resume && autoReturn && target === challenge) race.returnScore = hidePlayer.checked ? 'anonymous' : 'named'
      if (params.has('challenge')) clearChallenge()
      enter(route(mode)[race.done.length]!.id, race)
    }
    const closeCareer = bindCareer(home, () => ({
      cat: profile.selected.id, name: profile.name || profile.selected.label,
    }), enter)
    const closeGallery = bindGallery(home, this.textures, () => profile.selected)
    const closeCenter = bindCenter(home, begin)
    if (challenge) accept.onclick = () => begin(challenge.mode, challenge)
    const stocking = home.querySelector<HTMLButtonElement>('#stocking')!
    const lights = stocking.querySelectorAll('circle')
    lights.forEach(light => light.removeAttribute('fill'))
    let taps = 0
    stocking.onclick = () => {
      if (taps === lights.length) return
      unlockSound()
      lights[taps++]!.setAttribute('fill', '#ffd451')
      if (taps === lights.length) enter('christmas')
      else play('bell')
    }
    start.onclick = () => enter('lounge')
    kitchen.onclick = () => enter('kitchen')
    suds.onclick = () => enter('suds')
    parcel.onclick = () => enter('parcel')
    store.onclick = () => enter('store')
    garden.onclick = () => enter('garden')
    balcony.onclick = () => enter('balcony')
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      closeGallery()
      closeCareer()
      closeCenter()
      home.hidden = true
      accept.onclick = decline.onclick = null
      stocking.onclick = start.onclick = kitchen.onclick = balcony.onclick = garden.onclick = store.onclick = parcel.onclick = suds.onclick = null
      choices.replaceChildren()
      name.removeEventListener('compositionend', rename)
      name.oninput = name.onkeydown = name.onblur = null
    })
  }
}
