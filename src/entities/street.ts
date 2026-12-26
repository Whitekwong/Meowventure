import type { Scene } from 'phaser'
import type { ClinicLevel, MarketLevel, Point } from '../levels/lounge'
import { ward } from '../levels/clinic'
import { chase } from '../levels/market'
import { Clinic } from '../systems/clinic'
import { Market } from '../systems/market'
import { reduced } from '../systems/feedback'
import type { RunState } from '../systems/run'
import { frames as garden } from './garden'

export const streetFrames = {
  nurse: [0, 0, 164, 224], bell: [172, 0, 100, 90], key: [280, 0, 120, 84],
  toy: [184, 106, 78, 78], paw: [284, 97, 82, 82], grill: [415, 7, 166, 104],
  melon: [430, 115, 112, 112], cart: [584, 6, 250, 234], cage: [0, 230, 210, 168],
  crate: [232, 244, 150, 122], lantern: [404, 253, 160, 145],
} satisfies Record<string, [number, number, number, number]>

type Art = ReturnType<typeof sprites>
function sprites(scene: Scene) {
  for (const [key, parts] of [['street', streetFrames], ['outdoors', garden]] as const) {
    const texture = scene.textures.get(key)
    for (const [name, frame] of Object.entries(parts)) if (!texture.has(name)) texture.add(name, 0, ...frame)
  }
  const art = (name: keyof typeof streetFrames, x: number, y: number, size = 1) =>
    scene.add.image(x, y, 'street', name).setScale(size)
  function dog(x: number, y: number, size: number) {
    const part = (name: string, dx: number, dy: number) => scene.add.image(dx, dy, 'outdoors', name)
    return scene.add.container(x, y, [
      part('tail', 83, -82), ...[-30, 62, -11, 80].map(dx => part('leg', dx, -24)), part('dog', -5, -86),
    ]).setScale(size)
  }
  return { art, dog }
}

export function drawStreet(scene: Scene, level: ClinicLevel | MarketLevel, slides: Map<string, Point>) {
  const tools = sprites(scene)
  const hospital = level.id === 'clinic'
  const ink = 0x512f3b
  const g = scene.add.graphics()
  const moving: (() => void)[] = []
  for (const p of level.platforms) {
    if (p.id === 'floor') continue
    const { width: w, height: h, x, y } = p
    const base = scene.add.graphics().setPosition(x, y)
    const slide = slides.get(p.id)
    if (slide) moving.push(() => base.setPosition(slide.x, slide.y))
    const light = p.id.startsWith('lamp')
    const color = hospital ? (p.oneWay ? 0x71acc2 : 0x55bba7) : (light ? 0xec7744 : 0xbc4355)
    base.lineStyle(5, ink).fillStyle(color).fillRoundedRect(0, 0, w, h, 10).strokeRoundedRect(0, 0, w, h, 10)
    base.lineStyle(6, hospital ? 0xe6ffff : 0xffdd87).lineBetween(7, 5, w - 7, 5)
    for (let i = 22; i < w - 13; i += 42) {
      base.lineStyle(9, hospital ? 0x32646d : 0xffcd7f, .68).lineBetween(i, 13, i - 6, Math.min(h - 6, 36))
    }
    if (h > 84) {
      base.fillStyle(hospital ? 0xffefc7 : 0x63314f).fillRoundedRect(16, 47, w - 32, h - 60, 10)
      base.lineStyle(8, color).lineBetween(w / 2 - 27, 68, w / 2 + 27, 68)
    }
    if (!hospital && p.id.startsWith('stall')) {
      for (let dx = 28; dx < w - 15; dx += 42) {
        base.fillStyle(dx % 84 === 28 ? 0xffc879 : 0xf78268)
        base.fillTriangle(dx - 14, 41, dx + 14, 41, dx, 55)
      }
    }
    if (light) {
      for (const dx of [48, w - 48]) {
        const lantern = tools.art('lantern', x + dx, y + 59, .62)
        const rope = scene.add.graphics()
        const hang = () => {
          lantern.x = base.x + dx
          rope.clear().lineStyle(5, ink).lineBetween(x + dx, 0, lantern.x, y)
        }
        if (slide) moving.push(hang)
        else hang()
      }
    }
  }
  for (const area of [level.water, level.sink]) {
    if (!area) continue
    const { x, width: w, y } = area
    g.fillStyle(0x27678a).fillRoundedRect(x, y - 5, w, 90, 16)
    for (let dx = 17; dx < w; dx += 36) {
      g.fillStyle(0x69ccdc).fillEllipse(x + dx, y + 4, 39, 25)
      g.fillStyle(0xd8ffef).fillEllipse(x + dx - 4, y, 19, 6)
    }
    g.fillStyle(0xff805c).fillTriangle(x - 22, y - 5, x - 5, y - 5, x - 14, y - 30)
  }
  const mats = (level.id === 'clinic' ? [level.wardMat, level.dock] : [level.dock]).map(point => {
    scene.add.image(point.x, point.y + 8, 'props', 'rug').setScale(.68)
    scene.add.image(point.x - 108, point.y, 'signs', 'flag').setOrigin(0, 1)
    const tick = scene.add.graphics().setPosition(point.x - 78, point.y - 104)
    tick.lineStyle(6, 0x25877e).lineBetween(0, 0, 9, 9).lineBetween(9, 9, 24, -8)
    return { point, tick }
  })
  const update = level.id === 'clinic' ? drawClinic(scene, level, tools) : drawMarket(scene, level, tools)
  return (run: RunState, x: number, y: number, facing: number) => {
    for (const move of moving) move()
    for (const { point, tick } of mats) tick.setVisible(run.checkpoint === point)
    update(run, x, y, facing)
  }
}

function drawClinic(scene: Scene, level: ClinicLevel, { art, dog }: Art) {
  const { door, bell, alarm } = level
  const gate = scene.add.graphics().setPosition(door.x, door.y)
  gate.fillStyle(0x487a89).fillRoundedRect(-40, -604, 80, 604, 12)
  gate.fillStyle(0xb5e5d5).fillRoundedRect(-32, -335, 64, 322, 14)
  gate.fillStyle(0x512f3b).fillCircle(0, -119, 13).fillRect(-7, -121, 14, 30)
  const key = art('key', level.key.x, level.key.y - 48, .78)
  const toy = art('toy', level.toy.x, 574, .7).setDepth(3)
  const mark = art('paw', 0, 503, .55)
  dog(level.dog.x, level.dog.y, .72)
  const bark = scene.add.text(level.dog.x, 438, '汪！', { font: 'bold 31px sans-serif', color: '#fffde0',
    backgroundColor: '#177f73', padding: { x: 9, y: 2 } }).setOrigin(.5)
  const call = art('bell', bell.x, bell.y - 36, .86)
  art('paw', bell.x, bell.y - 87, .48)
  const ring = art('bell', alarm.x, alarm.y - 38)
  const ready = art('paw', alarm.x, alarm.y - 116, .7)
  const cages = level.cages.map(({ id, x, y }, i) => {
    art('cage', x, y - 73)
    const cat = scene.add.image(x, y - 24, 'cat', ['orange', 'siamese', 'ragdoll'][i]!).setOrigin(.5, 1)
    const bars = scene.add.graphics().setPosition(x, y)
    for (let dx = -50; dx <= 50; dx += 25) bars.lineStyle(8, 0xffedc0).lineBetween(dx, -115, dx, -21)
    const paw = art('paw', x, y - 66, .63)
    return { id, bars, paw, cat, x, y }
  })
  const nurses = ward.patrol.map(() => {
    const cone = scene.add.graphics()
    const rabbit = art('nurse', 0, 504, .9)
    const status = scene.add.text(0, 0, '', { font: 'bold 31px sans-serif', color: '#fffde0', backgroundColor: '#bb3847', padding: { x: 9, y: 2 } }).setOrigin(.5)
    return { cone, rabbit, status }
  })
  return ({ prank: state }: RunState, x: number, y: number, facing: number) => {
    if (!(state instanceof Clinic)) return
    const t = reduced ? 0 : state.time / 137
    gate.setVisible(!state.key)
    key.setVisible(!state.key).setAngle(8 * Math.sin(t))
    toy.setPosition(state.carrying ? x + 46 * facing : state.toyX, state.carrying ? y - 28 : 575).setScale(state.carrying ? .49 : .7)
    mark.setVisible(!state.carrying).setX(state.toyX)
    bark.setVisible(state.distraction === 'dog')
    call.setAngle(state.distraction === 'bell' ? 18 * Math.sin(t * 2) : 0)
    ready.setVisible(state.opened.size === 3 && state.phase !== 'caught')
    ring.setAngle(state.phase === 'caught' ? 24 : 0)
    for (const c of cages) {
      const free = state.opened.has(c.id)
      c.bars.setVisible(!free)
      c.paw.setVisible(!free && state.key)
      c.cat.setPosition(c.x, free ? c.y - 149 - 7 * Math.abs(Math.sin(t)) : c.y - 24)
    }
    nurses.forEach(({ cone, rabbit, status }, i) => {
      const quiet = i === 0 && state.distraction
      const nx = state.nurseX(i)
      const alert = Math.abs(x - nx) < ward.sight && state.alertMs > 0
      rabbit.setPosition(nx, 503 + 3 * Math.sin(t)).setFlipX(!!quiet)
      cone.clear()
      if (!quiet) {
        const color = alert ? 0xcf2135 : 0xe4434d
        cone.fillStyle(color, alert ? .5 : .24).fillTriangle(nx, 420, nx - ward.sight, 604, nx + ward.sight, 604)
        cone.lineStyle(6, color).lineBetween(nx - ward.sight, 601, nx + ward.sight, 601)
      }
      status.setPosition(nx, 351)
      const label = quiet ? '♪ ' + Math.ceil(state.quietMs / 1000) : alert ? '!!' : '!'
      if (status.text !== label) status.setBackgroundColor(quiet ? '#177f73' : '#bb3847').setText(label)
    })
  }
}

function drawMarket(scene: Scene, level: MarketLevel, { art, dog }: Art) {
  const fish = art('grill', level.grill.x, level.grill.y - 38, .84)
  const paw = art('paw', level.grill.x, level.grill.y - 126, .66)
  const fruit = art('crate', 3700, 553, .83)
  const melon = art('melon', 3700, 461, .86)
  const cart = art('cart', 4000, 605, .87).setOrigin(.5, 1)
  const pup = dog(3510, 604, .8)
  pup.scaleX = -.8
  const warning = scene.add.text(0, 0, '!', { font: 'bold 38px sans-serif', color: '#fffde0', backgroundColor: '#bf3348', padding: { x: 12 } }).setOrigin(.5)
  const crates = level.crates.map(({ x, y, id }) => ({
    id, box: art('crate', x, y - 43, .74), paw: art('paw', x, y - 110, .6),
  }))
  for (const x of [chase.start, chase.finish]) {
    const line = scene.add.graphics().setPosition(x, 604)
    for (let i = 0; i < 10; i++) {
      line.fillStyle(0xffeeab).fillRect(i % 2 * 15, i * 10, 15, 10)
      line.fillStyle(0x402d44).fillRect((1 - i % 2) * 15, i * 10, 15, 10)
    }
  }
  return ({ prank: state, elapsedMs }: RunState, x: number) => {
    if (!(state instanceof Market)) return
    const t = state.crashMs / chase.crashMs
    const ramp = (start: number, span: number) => Math.max(0, Math.min(1, (t - start) / span))
    const toss = ramp(0, .25)
    const roll = ramp(.46, .3)
    const crash = ramp(.76, .24)
    const running = state.phase === 'chasing'
    paw.setVisible(state.phase === 'ready')
    fish.setVisible(t < .33).setPosition(level.grill.x + 226 * toss, 462 + 90 * toss - (reduced ? 0 : 132 * Math.sin(toss * Math.PI)))
    fruit.setAngle(69 * ramp(.45, .14))
    melon.setPosition(3700 + roll * 214, 461 + 94 * ramp(.46, .11)).setAngle(reduced ? 0 : roll * 300)
    cart.setX(4000 + crash * 177).setAngle(-18 * crash)
    const dx = running ? state.dogX : 3510 + 136 * ramp(.23, .23) + 404 * crash
    const bob = reduced || !running || state.slowMs ? 0 : 15 * Math.abs(Math.sin(elapsedMs / 82))
    pup.setVisible(state.phase !== 'caught').setPosition(dx, 604 - bob).setAngle(state.slowMs ? -17 : 0)
    warning.setVisible(running || state.phase === 'waiting').setPosition(Math.max(dx, x - 458), 420 - bob)
      .setText(state.slowMs ? '…' : '!')
    for (const crate of crates) {
      const down = state.tipped.has(crate.id)
      crate.paw.setVisible(!down && running)
      crate.box.setAngle(down ? -66 : 0)
    }
  }
}
