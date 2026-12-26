import type { GameObjects, Scene } from 'phaser'
import type { Cat } from '../config/cats'
import { viewport } from '../config/game'
import { washFrames } from './suds'
import { collar } from '../systems/career'
import { play, reduced } from '../systems/feedback'
import type { RunState } from '../systems/run'

const stories = {
  lounge: ['到家啦，专车直达！', '再绕一圈，就一圈！'],
  kitchen: ['谁把面粉带回家了？', '地毯上多了一串签名。'],
  balcony: ['收衣服，顺便收一只猫。', '这只袜子刚好够睡。'],
  garden: ['嘘……没跟过来吧？', '门口有位摇尾巴的客人！'],
  store: ['原来罐头一直在猫碗旁边，被纸箱挡住啦！', '原来罐头就在猫碗旁，纸箱后还有一摞！'],
  clinic: ['溜出医院，闻到烤鱼香啦！', '铃响了，三位病号集体出院！'],
  roof: ['你回来了！快让我抱抱。', '抓错猫啦！快让我抱抱。'],
  market: ['夜市打烊了，去屋顶看星星。', '一条烤鱼，换来整条街的追兵！'],
  suds: ['顺着泡泡，飘到宠物医院门口！', '整条街都闻到了猫猫的配方！'],
  parcel: ['搭上顺风车啦！下一站，泡泡洗衣店。', '退回了 327 件包裹，漏掉了一只猫！'],
} as const

export const dispatchFrames = {
  street: [0, 0, 1664, 720], truck: [0, 730, 800, 280],
  wheel: [820, 730, 140, 140], bubble: [960, 730, 140, 140],
} satisfies Record<string, [number, number, number, number]>

const ramp = (t: number, start: number, duration: number) => Math.max(0, Math.min(1, (t - start) / duration))
const ease = (p: number) => 1 - (1 - p) ** 3

// Everything, including the fish flight, runs on one disposable clock, outside physics.
export function homecoming(scene: Scene, cat: Cat, run: RunState, ending: HTMLElement, done: () => void) {
  const rewards = run.rewards!
  const { id } = rewards
  const finale = id === 'store' || id === 'roof'
  const perfect = run.stars === 3
  const fresh = rewards.unlocked.length > 0
  const gold = rewards.unlocked.includes(collar)
  const duration = id === 'roof' ? 6600 : id === 'parcel' || id === 'suds' || id === 'clinic' || id === 'market' ? (rewards.replay ? 2600 : 4000) :
    gold ? 4400 : fresh ? 3600 : rewards.replay ? 1600 : 2400
  const count = run.collectedIds.size
  const caption = ending.querySelector<HTMLElement>('#epilogue')!
  const prize = ending.querySelector<HTMLElement>('#prize')!
  caption.textContent = stories[id][perfect ? 1 : 0]
  prize.textContent = fresh ? '解锁 · ' + rewards.unlocked.join(' ＋ ') : ''
  prize.hidden = true
  ending.hidden = false
  ending.querySelector('button')!.focus()

  const stage = scene.add.container(viewport.width / 2, viewport.height / 2).setScrollFactor(0).setDepth(10)
  function add<T extends GameObjects.GameObject>(obj: T) {
    stage.add(obj)
    return obj
  }
  const art = (x: number, y: number, key: string, frame: string) => add(scene.add.image(x, y, key, frame))
  const ink = 0x60362b
  if (id === 'suds' || id === 'clinic' || id === 'market') {
    add(scene.add.image(0, 0, id))
  } else if (id !== 'parcel') {
    add(scene.add.image(0, 0, 'lounge').setDisplaySize(viewport.width, viewport.height))
    add(scene.add.rectangle(0, 0, viewport.width, viewport.height, 0x572442, .12))
    add(scene.add.ellipse(0, 154, 1100, 142, 0x683429, .24))
    add(scene.add.ellipse(0, 144, 1080, 136, 0xe3875e).setStrokeStyle(7, ink))
    add(scene.add.ellipse(0, 141, 1010, 109, 0xffcb86).setStrokeStyle(4, 0xffefbd))
  }
  const shadow = add(scene.add.ellipse(0, 148, 300, 40, 0x723925, .25))
  const tail = scene.add.image(-24, -24, 'cat', cat.id + '-tail').setOrigin(38 / 44, 60 / 84)
  const paws = [-10, 23, -21, 11].map(x => scene.add.image(x, -23, 'cat', cat.id + '-paw').setOrigin(.5, 61 / 84))
  const body = scene.add.image(0, 0, 'cat', cat.id).setOrigin(56 / 116, 1)
  const hero = scene.add.container(0, 146, [tail, ...paws, body]).setScale(2.6)
  const beats: ((t: number) => void)[] = []
  function sneakAway() {
    const clinic = id === 'clinic'
    art(-389, 75, 'street', clinic ? 'nurse' : 'cart').setScale(1.48)
    const prop = art(0, 0, 'street', clinic ? 'toy' : 'melon').setScale(1.2)
    shadow.y = 242
    beats.push(t => {
      const p = ease(ramp(t, .04, .65))
      hero.setPosition(-265 + 395 * p, 240 - 122 * Math.sin(Math.PI * p))
      prop.setPosition(-474 + 760 * p, 181 - 56 * Math.abs(Math.sin(3 * Math.PI * p))).setAngle(540 * p)
      hero.angle = -11 * Math.sin(2 * Math.PI * p)
    })
  }

  function catchARide() {
    const sheet = scene.textures.get('dispatch')
    for (const [name, frame] of Object.entries(dispatchFrames)) {
      if (!sheet.has(name)) sheet.add(name, 0, ...frame)
    }
    const street = art(0, 0, 'dispatch', 'street')
    stage.sendToBack(street)
    const stripes = Array.from({ length: 6 }, () => add(scene.add.rectangle(0, 259, 134, 11, 0xffdf9d)))
    shadow.setDisplaySize(808, 48).setY(237)
    stage.add(hero)
    const truck = art(0, 0, 'dispatch', 'truck').setOrigin(0)
    const wheels = [141, 640].map(x => ({ x, wheel: art(0, 173, 'dispatch', 'wheel') }))
    const bubbles = Array.from({ length: 9 }, (_, i) =>
      art(0, 0, 'dispatch', 'bubble').setScale(.24 + i % 3 * .22))
    const stamp = perfect ? add(scene.add.text(0, 0, '已退回', {
      font: 'bold 32px sans-serif', color: '#ad372b', backgroundColor: '#ffedbb', padding: { x: 9, y: 4 },
    }).setOrigin(.5).setAngle(-9)) : undefined
    beats.push(t => {
      const drive = ease(ramp(t, 0, .38))
      const pop = ramp(t, .21, .28)
      const bob = Math.sin(42 * t) * 3
      street.x = 190 - 380 * t
      stripes.forEach((stripe, i) => { stripe.x = 775 - (i * 274 + 2466 * t) % 1644 })
      truck.setPosition(-495 - 965 * (1 - drive) + 50 * t, -86 + bob)
      shadow.x = truck.x + 397
      for (const { x, wheel } of wheels) {
        wheel.setX(truck.x + x).setRotation((truck.x + 2466 * t) / 64)
      }
      hero.setPosition(truck.x + 234, truck.y + 210 - 114 * ease(pop) - 32 * Math.sin(Math.PI * pop))
      hero.setScale(2.35, 1.24 + 1.11 * ease(pop)).setAngle(3 * Math.sin(16 * t))
      stamp?.setPosition(truck.x + 239, truck.y + 128).setScale(ease(ramp(t, .47, .11)))
      bubbles.forEach((bubble, i) => {
        const p = (t * 1.3 + i * .37) % 1
        bubble.setPosition(733 - 1500 * p, 51 - i % 4 * 65 - 75 * p + Math.sin(i + 12 * t) * 19)
          .setAlpha(.86 * ease(ramp(t, .36, .2)))
      })
    })
  }

  function floatAway() {
    const sheet = scene.textures.get('wash')
    for (const [name, rect] of Object.entries(washFrames)) if (!sheet.has(name)) sheet.add(name, 0, ...rect)
    art(-386, 91, 'wash', 'washer')
    const lift = art(0, 0, 'wash', 'bubble').setScale(1.34)
    const bubbles = Array.from({ length: perfect ? 32 : 9 }, (_, i) =>
      art(0, 0, 'wash', 'bubble').setScale(.17 + i % 5 * .07))
    beats.push(t => {
      const p = ease(ramp(t, 0, .8))
      hero.x = -384 + 486 * p
      hero.y = 218 - 232 * p + 10 * Math.sin(13 * t)
      hero.angle = 5 * Math.sin(12 * t)
      lift.setPosition(hero.x, hero.y + 111)
      shadow.setY(251).setScale(1 - .6 * p)
      bubbles.forEach((bubble, i) => {
        const progress = (t + i * .31) % 1
        bubble.setPosition(-548 + i * 303 % 1096 + 37 * Math.sin(8 * t + i), 405 - 785 * progress)
      })
    })
  }

  function rideRobot() {
    const robot = art(0, 93, 'props', 'robot').setScale(2.25)
    hero.add(scene.add.image(41, -19, 'props', 'dinner').setScale(.44).setAngle(-10))
    beats.push(t => {
      const loop = perfect ? 2 * Math.PI * ramp(t, .32, .46) : 0
      const lift = 1 - Math.cos(loop)
      robot.x = hero.x = -70 - 760 * (1 - ease(ramp(t, 0, .38))) + 230 * Math.sin(loop)
      robot.y = 93 - lift * 24
      hero.y = robot.y - 45 + 3 * Math.sin(28 * t)
      hero.scaleX = Math.cos(loop) < 0 ? -2.6 : 2.6
      shadow.y = robot.y + 53
    })
  }

  function leavePawprints() {
    const rug = perfect ? art(-70, 136, 'props', 'rug').setScale(2.35, 1.65) : undefined
    const prints = Array.from({ length: 6 }, (_, i) => {
      const mark = add(scene.add.graphics()).setPosition(-421 + i * 67, 131 + (i % 2) * 25)
      mark.fillStyle(0xfff9e9).fillEllipse(0, 0, 21, 25)
      for (let d = -1; d <= 1; d++) mark.fillCircle(16 - 4 * Math.abs(d), d * 11, 4.8)
      return mark
    })
    const powder = Array.from({ length: 23 }, (_, i) =>
      add(scene.add.circle(0, 0, 5 + i % 5 * 2, 0xfffdf3, .91)))
    beats.push(t => {
      const step = ramp(t, 0, .5)
      const shake = ramp(t, .48, .23)
      hero.x = -661 + 760 * (1 - (1 - step) ** 2)
      hero.y = 143 - Math.abs(15 * Math.sin(step * Math.PI * 5))
      hero.angle = 7 * Math.sin(shake * Math.PI * 6)
      paws.forEach((paw, i) => { paw.angle = (i % 2 ? 1 : -1) * Math.sin(step * Math.PI * 10) * 32 })
      rug?.setAlpha(ease(ramp(t, .4, .14)))
      prints.forEach(mark => mark.setVisible(hero.x > mark.x + 25))
      powder.forEach((dot, i) => {
        const p = ramp(t, .5 + i % 4 * .03, .28)
        dot.setPosition(hero.x - 105 + i * 37 % 184 + Math.cos(i) * p * 210,
          hero.y - 135 + 26 * Math.sin(i) - 330 * p + 420 * p * p).setAlpha(1 - p)
      })
    })
  }

  function catchInHammock() {
    const line = add(scene.add.graphics())
    for (const x of [-325, 195]) {
      line.lineStyle(10, ink).lineBetween(x, -368, x, 40)
      line.lineStyle(4, 0xffdc9b).lineBetween(x, -368, x, 40)
      line.fillStyle(0xffce69).fillCircle(x, 42, 13).lineStyle(5, ink).strokeCircle(x, 42, 13)
    }
    const socks = ['coral', 'aqua'].map((frame, i) => art(-266 + i * 402, 38, 'laundry', frame).setScale(1.38))
    const mask = scene.add.graphics().fillStyle(0x276d72).lineStyle(2, ink)
    mask.fillRoundedRect(-6, -63, 60, 25, 12).strokeRoundedRect(-6, -63, 60, 25, 12)
    mask.lineStyle(2.4, 0xffe2a1)
    for (const x of [9, 39]) mask.lineBetween(x - 6, -52, x, -48).lineBetween(x, -48, x + 6, -52)
    hero.add(mask.setAngle(-4))
    const sling = add(scene.add.graphics())
    const z = add(scene.add.text(74, -105, 'Z z', { font: 'bold 48px sans-serif', color: '#3e7773', stroke: '#fff6dc', strokeThickness: 7 }))
    beats.push(t => {
      const drop = ramp(t, 0, .42)
      const bounce = ramp(t, .42, .42)
      const sleep = perfect ? ease(ramp(t, .54, .22)) : 0
      const dip = 40 * Math.sin(bounce * Math.PI * 3) * (1 - bounce)
      hero.x = -65 + 75 * Math.sin(drop * Math.PI)
      hero.y = 89 - 540 * (1 - drop * drop) + dip
      hero.scaleY = 2.6 - sleep * .26
      mask.setAlpha(sleep).setY(-31 * (1 - sleep))
      z.setAlpha(sleep).setY(-100 - sleep * 36)
      sling.clear()
      for (const [width, color] of [[91, ink], [80, 0x338986], [57, 0x87d5b9], [9, 0xffedbc]] as const) {
        sling.lineStyle(width, color).beginPath()
        for (let i = 0; i <= 32; i++) {
          const x = -325 + i * 16.25
          const y = 42 + (44 + 31 * drop + dip) * Math.sin(Math.PI * i / 32)
          if (i === 0) sling.moveTo(x, y)
          else sling.lineTo(x, y)
        }
        sling.strokePath()
      }
      socks.forEach((sock, i) => sock.setY(24 + Math.sin(i * 2 + 10 * t) * 13 + dip - (1 - drop) * 470).setAngle(i * 52 - 28))
    })
  }

  function hideInBox() {
    const box = art(136, 86, 'outdoors', 'open').setScale(1.06)
    const dogTail = scene.add.image(70, -56, 'outdoors', 'tail').setOrigin(.18, .8)
    const eyes = scene.add.graphics().fillStyle(0x492c28)
    for (const dx of [-71, -39]) eyes.fillEllipse(dx, -107, 11, 17)
    const dog = add(scene.add.container(-343, 143, [dogTail,
      ...[-30, 62, -11, 80].map(x => scene.add.image(x, -46, 'outdoors', 'leg').setOrigin(.5, 0)),
      scene.add.image(-105, -160, 'outdoors', 'dog').setOrigin(0), eyes]).setScale(-1.34, 1.34))
    const sign = add(scene.add.text(-50, -162, perfect ? '!' : '…?', {
      font: 'bold 64px sans-serif', color: '#d34a34', stroke: '#fff6dc', strokeThickness: 9,
    }))
    beats.push(t => {
      const dash = ramp(t, 0, .41)
      hero.x = -760 + 904 * (1 - (1 - dash) ** 2)
      hero.y = 133 - 46 * ease(ramp(t, .42, .1)) - Math.abs(24 * Math.sin(dash * Math.PI * 4)) - 120 * Math.sin(Math.PI * ramp(t, .2, .21))
      hero.scaleX = t < .44 ? 2.6 : -2.6
      paws.forEach((paw, i) => { paw.angle = (i % 2 ? 1 : -1) * Math.sin(dash * Math.PI * 8) * 34 })
      box.angle = 5 * Math.sin(4 * Math.PI * ramp(t, .41, .22))
      sign.setScale(ease(ramp(t, .46, .1)))
      dog.setVisible(perfect).setX(-820 + 475 * ease(ramp(t, .46, .26)))
      dogTail.angle = 25 * Math.sin(t * 41)
    })
  }

  function revealDinner() {
    hero.x = -229
    art(0, 96, 'props', 'dinner').setScale(1.32)
    const cans = perfect ? [0, 1, 2].map(() => art(179, 80, 'props', 'dinner').setScale(.84)) : []
    art(175, 107, 'goods', 'bowl')
    const carton = art(0, 54, 'goods', 'carton')
    beats.push(t => {
      stage.setScale(1 + 1.2 * (1 - ease(ramp(t, 0, .52))))
      carton.x = 465 * ease(ramp(t, .18, .36))
      cans.forEach((can, i) => {
        const p = ramp(t, .47 + i * .08, .24)
        can.setVisible(p > 0).setY(91 - (65 + i * 57) * p - 68 * Math.sin(Math.PI * p))
      })
      hero.y = 146 - (perfect ? 50 * Math.sin(Math.PI * ramp(t, .55, .17)) : 0)
    })
  }

  function putOnCollar() {
    const necklace = scene.add.graphics()
    for (const [width, color] of [[6, ink], [4, 0xffbc31]] as const) {
      necklace.lineStyle(width, color).lineBetween(-6, -24, 10, -17).lineBetween(10, -17, 31, -19)
    }
    const charm = scene.add.image(11, -14, 'props', 'fish').setScale(.27)
    hero.add([necklace, charm])
    beats.push(t => {
      const p = ease(ramp(t, .72, .17))
      necklace.setY(-64 * (1 - p)).setAlpha(p)
      if (id === 'garden') hero.y -= 52 * p
      if (id === 'balcony') hero.y -= 25 * p
      charm.setY(-14 - 64 * (1 - p)).setAlpha(p)
    })
  }

  function bankFish() {
    const x = finale ? -466 : id === 'parcel' ? 483 : 410
    const y = id === 'parcel' ? 157 : 91
    const jar = add(scene.add.graphics()).setPosition(x, y)
    jar.fillStyle(0xfff6da).lineStyle(6, ink).fillRoundedRect(-89, -57, 178, 116, 32).strokeRoundedRect(-89, -57, 178, 116, 32)
    jar.fillStyle(0x328581).fillRoundedRect(-71, -74, 142, 27, 10).strokeRoundedRect(-71, -74, 142, 27, 10)
    jar.fillStyle(ink).fillRoundedRect(-38, -66, 76, 8, 4)
    const total = add(scene.add.text(x, y + 6, '', { font: 'bold 29px sans-serif', color: '#693829', align: 'center' }).setOrigin(.5))
    const fish = Array.from({ length: count }, () => art(0, 0, 'props', 'fish').setScale(.85))
    beats.push(t => {
      let landed = 0
      fish.forEach((item, i) => {
        const p = ramp(t, .47 + i * Math.min(.045, .28 / Math.max(1, count - 1)), .22)
        if (p === 1) landed++
        item.setVisible(p > 0 && p < 1).setPosition(hero.x + (x - hero.x) * p, y - 65 - Math.sin(p * Math.PI) * 167).setAngle(90 * p)
      })
      jar.setScale(1 + .05 * Math.sin(Math.PI * ramp(t, .69, .25) * 6))
      const balance = rewards.balance - count + landed
      total.setText(['鱼干 +' + landed, '共 ' + balance]).setScale(Math.min(1, 146 / total.width))
    })
  }

  function showPrize() {
    const sparkle = add(scene.add.graphics().fillStyle(0xfff6b0))
    for (const x of [-216, 0, 216]) {
      sparkle.fillPoints([{ x, y: -23 }, { x: x + 12, y: 0 }, { x, y: 23 }, { x: x - 12, y: 0 }], true)
    }
    beats.push(t => {
      if (t >= .57) prize.hidden = false
      sparkle.setPosition(hero.x, hero.y - 235 + 12 * Math.sin(22 * t)).setAlpha(ease(ramp(t, .57, .13)))
    })
  }

  let box: HTMLButtonElement | undefined
  function welcomeBack() {
    const bill = rewards.bill!
    const owner = add(scene.add.image(182, -28, 'hug').setScale(.9))
    const visitors = add(scene.add.image(-303, -66, 'guests').setScale(.84))
    const lines = [
      '第二幕赔偿单  ·  ' + bill.stages + '/5 关',
      '损失 ¥' + bill.loss + '   受害商户 ' + bill.shops + ' 家',
      '鱼干 ' + bill.fish + ' 条   失误 ' + bill.falls + ' 次',
      '通缉等级  ·  ' + bill.rank,
    ]
    ending.setAttribute('aria-description', lines.join('，'))
    const receipt = add(scene.add.text(-304, 107, lines, { font: 'bold 26px sans-serif', color: '#653a36', align: 'center', backgroundColor: '#fff2d0',
      lineSpacing: 6, padding: { x: 24, y: 12 } }).setOrigin(.5).setAngle(-3))
    box = document.createElement('button')
    box.id = 'new-box'
    box.textContent = '钻进新纸箱'
    box.hidden = true
    ending.append(box)
    let packed = false
    const parcel = add(scene.add.graphics().setPosition(453, 164))
    parcel.fillStyle(0xd98949).lineStyle(6, ink).fillRoundedRect(-97, -112, 194, 118, 6).strokeRoundedRect(-97, -112, 194, 118, 6)
    parcel.fillStyle(0xffcd85)
    for (const x of [-96, 0]) parcel.fillRect(x, -112, 96, 38).strokeRect(x, -112, 96, 38)
    parcel.fillStyle(ink).fillCircle(0, -32, 13)
    for (const x of [-18, 0, 18]) parcel.fillCircle(x, x ? -48 : -55, 6)
    const label = box
    label.onclick = event => {
      event.stopPropagation()
      packed = true
      hero.setPosition(449, 93).setScale(1.54)
      stage.bringToTop(parcel)
      shadow.setX(449)
      caption.textContent = '第二幕 · 完　　收件人？还是我。'
      label.hidden = true
      ending.querySelector<HTMLButtonElement>('#score')!.focus()
      play('punch')
    }
    let rang = false
    beats.push(t => {
      const jump = ease(ramp(t, .03, .31))
      if (!packed) hero.setPosition(-380 + 577 * jump, 155 - 52 * jump - 98 * Math.sin(Math.PI * jump)).setScale(1.95)
      owner.setAngle(-6 * Math.sin(Math.PI * ramp(t, .18, .19)))
      const door = ease(ramp(t, .4, .17))
      visitors.setAlpha(door).setX(-530 + 227 * door)
      receipt.setAlpha(ramp(t, .56, .12))
      parcel.setAlpha(ramp(t, .8, .15))
      if (t >= .4 && !rang) {
        rang = true
        if (!reduced) play('bell')
        caption.textContent = '叮咚！楼下五位说，想跟你对个账。'
      }
      if (t >= .94 && !packed && label.hidden) {
        caption.textContent = '第二幕 · 完　　咦，门口还有个新纸箱……'
        label.hidden = false
      }
    })
  }

  const storiesByLevel = {
    roof: welcomeBack,
    lounge: rideRobot, kitchen: leavePawprints, balcony: catchInHammock,
    garden: hideInBox, store: revealDinner, parcel: catchARide, suds: floatAway, clinic: sneakAway, market: sneakAway,
  }
  storiesByLevel[id]()
  if (id !== 'parcel') stage.add(hero)
  if (id === 'balcony' || id === 'garden') stage.moveTo(hero, stage.getIndex(shadow) + 1)
  if (gold) putOnCollar()
  if (id !== 'roof') bankFish()
  if (fresh) showPrize()

  function render(t: number) {
    for (const update of beats) update(t)
    if (id !== 'parcel') shadow.x = hero.x
    tail.angle = 13 * Math.sin(15 * t)
  }
  render(reduced ? 1 : 0)
  const clock = reduced ? undefined : scene.tweens.addCounter({
    from: 0, to: 1, duration,
    onUpdate: tween => render(tween.getValue()!),
    onComplete: () => { if (!finale) done() },
  })
  return () => {
    ending.removeAttribute('aria-description')
    box?.remove()
    clock?.stop()
    stage.destroy()
  }
}
