import type { Scene } from 'phaser'
import type { Point, SudsLevel } from '../levels/lounge'
import { wash } from '../levels/suds'
import { WashCycle } from '../systems/suds'
import { reduced } from '../systems/feedback'
import type { RunState } from '../systems/run'

export const washFrames = {
  bubble: [0, 0, 200, 200], washer: [206, 0, 314, 324],
  basket: [526, 0, 294, 155], fan: [530, 161, 170, 170],
} satisfies Record<string, [number, number, number, number]>

export function drawSuds(scene: Scene, level: SudsLevel, slides: Map<string, Point>) {
  const texture = scene.textures.get('wash')
  for (const [key, rect] of Object.entries(washFrames)) if (!texture.has(key)) texture.add(key, 0, ...rect)
  const ink = 0x573934
  const art = (frame: keyof typeof washFrames, x: number, y: number) => scene.add.image(x, y, 'wash', frame)
  const text = (x: number, y: number, name: string, size = 25) =>
    scene.add.text(x, y, name, { font: 'bold ' + size + 'px sans-serif', color: '#fff6d5',
      stroke: '#364951', strokeThickness: 6 }).setOrigin(.5)
  const box = (x: number, y: number, w: number, h: number, color: number, radius = 12) =>
    scene.add.graphics().setPosition(x, y).fillStyle(color).lineStyle(5, ink)
      .fillRoundedRect(0, 0, w, h, radius).strokeRoundedRect(0, 0, w, h, radius)
  const sign = (x: number, name: string) => {
    const g = scene.add.graphics().lineStyle(5, ink)
    for (const offset of [-87, 87]) g.lineBetween(x + offset, 0, x + offset, 204)
    box(x - 133, 195, 266, 63, 0x206e70, 23).lineStyle(2, 0xffdf94).strokeRoundedRect(7, 7, 252, 49, 18)
    text(x, 226, name + '  →', 28)
  }
  sign(287, '泡泡洗衣店')
  sign(1880, '五泡连跳')
  sign(3560, '湿滑快车道')
  sign(4940, '熨烫区')
  sign(5950, '强风烘干')
  sign(7300, '混合洗涤')
  sign(8390, '取衣出口')

  const floor = scene.add.graphics()
  floor.fillStyle(0x7ce6ed, .87).fillRoundedRect(wash.wetLeft, 597, wash.wetRight - wash.wetLeft, 43, 21)
  for (let x = wash.wetLeft + 60; x < wash.wetRight; x += 105) {
    floor.lineStyle(7, 0xfff6d4).lineBetween(x - 13, 609, x, 618).lineBetween(x, 618, x - 13, 627)
  }
  for (const { x, y, width } of [level.sink, level.water]) {
    floor.fillStyle(0x276080).fillRoundedRect(x, y, width, 79, 12)
    floor.fillStyle(0x4bcadf).fillRoundedRect(x, y + 8, width, 58, 14)
    for (let i = 17; i < width - 10; i += 32) {
      floor.fillStyle(0xb2fbf4).fillCircle(x + i, y + 7, 17)
      floor.fillStyle(0x4bcadf).fillCircle(x + i, y + 13, 15)
    }
    for (let i = 30; i < width; i += 88) floor.fillStyle(0xf1ffff).fillEllipse(x + i, y + 32, 37, 5)
  }
  for (const x of [3935, 4383]) {
    floor.lineStyle(10, ink).lineBetween(x, 598, x, 644)
    floor.lineStyle(6, 0xffde46).lineBetween(x, 598, x, 644)
    text(x, 531, '↑', 46).setColor('#ffdc55')
  }
  const bubbles = level.platforms.filter(p => p.lift).map(p => {
    const x = p.x + p.width / 2
    const image = art('bubble', x, 0).setDisplaySize(p.width + 15, 134)
    const line = scene.add.graphics().setPosition(x, 0)
    const number = p.id.startsWith('hop') ? text(x, 0, p.label.slice(-1), 34) : undefined
    return { p, image, line, number }
  })
  for (const p of level.platforms) {
    const { x, y, width, height, id } = p
    if (id === 'floor' || p.lift) continue
    if (id === 'counter' || id === 'exit') {
      for (let i = 0; i < 2; i++) art('washer', x + width * (.25 + i / 2), y + height / 2)
        .setDisplaySize(width / 2, height + 6)
    } else if (id === 'basket') {
      art('basket', x + width / 2, y + height / 2).setDisplaySize(width, height + 4)
      continue
    } else if (id === 'towel') {
      box(x, y, width, height, 0x286f76)
      for (let i = 0; i < 3; i++) {
        const towel = box(x + 4 + 159 * i, y + 4, 157, 293, [0x6fd9b8, 0xffab8d, 0xffcf75][i]!)
        towel.lineStyle(7, 0xffefb7)
        for (const h of [226, 243, 260]) towel.lineBetween(5, h, 150, h)
        towel.lineStyle(4, 0xfff3c7, .5)
        for (const w of [21, 127]) towel.lineBetween(w, 16, w, 214)
        text(x + 81 + 159 * i, y + 116, '↑', 53)
      }
    } else {
      box(x, y, width, height, 0xe39661)
      box(x + 12, y + 12, width - 24, height - 24, 0xffdf97)
      text(x + width / 2, y + 73, '✦   熨衣板   ✦', 29)
    }
    if (p.climb === 'right') {
      const cloth = box(x + width - 54, y + 2, 55, height - 10, 0x71d4bd)
      cloth.lineStyle(5, 0xffefb7)
      for (const h of [height - 42, height - 28]) cloth.lineBetween(4, h, 51, h)
      text(x + width - 26, y + 61, '↑', 35)
    }
    box(x - 4, y, width + 8, 18, 0xffce75, 8)
  }
  const fan = art('fan', wash.fanRight, 404)
  const wind = Array.from({ length: 16 }, (_, i) => text(0, 357 + i % 4 * 52, i < 11 ? '⟵' : '⟶', 40)
    .setColor('#b8ffff').setAlpha(.89))
  const bottles = level.bottles.map((p, i) => {
    const color = [0xff8895, 0xffd347, 0x65ddbe][i]!
    const spill = scene.add.ellipse(p.x, p.y, 144, 20, color).setStrokeStyle(4, ink)
    const bottle = scene.add.container(p.x, p.y, [
      box(-18, -111, 36, 31, 0x257c77, 6), box(-37, -91, 74, 89, color, 22),
      box(-30, -74, 60, 58, 0xfff3d5, 19),
      scene.add.ellipse(0, -39, 27, 20, 0x257c77),
      ...[-1, 0, 1].map(n => scene.add.circle(15 * n, -59 + Math.abs(n) * 6, 6, 0x257c77)),
    ])
    const label = text(p.x, p.y - 137, p.scent, 22)
    return { p, bottle, spill, label }
  })
  const { washer, dock } = level
  art('washer', washer.x - 76, washer.y - 147).setDisplaySize(299, 306)
  const button = scene.add.circle(washer.x, washer.y - 60, 29, 0xffac61).setStrokeStyle(5, ink)
  const start = text(washer.x, washer.y - 61, '▶')
  const foam = Array.from({ length: 33 }, (_, i) => art('bubble', 0, 0).setScale(.23 + i % 6 * .08))
  scene.add.image(dock.x, dock.y + 8, 'props', 'rug').setScale(.8)
  scene.add.image(dock.x - 108, dock.y, 'signs', 'flag').setOrigin(0, 1)
  const check = text(dock.x - 69, dock.y - 101, '✓')

  return (run: RunState) => {
    const state = run.prank
    if (!(state instanceof WashCycle)) return
    const t = reduced ? 0 : run.elapsedMs / 1000
    for (const { p, image, line, number } of bubbles) {
      const bubble = state.bubbles.get(p.id)!
      const y = slides.get(p.id)!.y
      image.setY(y + 60).setVisible(!bubble.popped)
      number?.setY(y + 59).setVisible(!bubble.popped).setColor(state.chain.has(p.id) ? '#ffdb52' : '#fffef3')
      line.clear().setY(y)
      if (bubble.popped) continue
      const warning = bubble.age > wash.lifeMs * .7
      line.lineStyle(9, 0x245675).lineBetween(-72, 0, 72, 0)
      line.lineStyle(5, warning ? 0xff786e : 0xffffc8).lineBetween(-72, 0, 72 - 144 * bubble.age / wash.lifeMs, 0)
    }
    fan.setRotation(-t * 5)
    wind.forEach((arrow, i) => {
      const p = (i * .37 + t * .65) % 1
      arrow.x = wash.fanRight + (i < 11 ? -1 : 1) * (83 + p * (i < 11 ? 392 : 227))
    })
    for (const { p, bottle, spill, label } of bottles) {
      const tipped = state.tipped.has(p.id)
      bottle.setY(p.y - (tipped ? 37 : 0)).setAngle(tipped ? 90 : Math.sin(t * 3) * 3)
      spill.setVisible(tipped)
      label.setVisible(!tipped)
    }
    const ready = state.tipped.size === level.bottles.length
    button.setFillStyle(ready ? 0x39dba0 : 0xffac61)
    start.setVisible(state.phase === 'ready')
    const progress = state.foamMs / wash.foamMs
    foam.forEach((item, i) => {
      const rise = Math.max(0, Math.min(1, 2 * progress - (i % 11) * .09))
      item.setVisible(rise > 0)
      if (rise) item.setPosition(washer.x - 78 + Math.sin(7 * i) * 312 * rise,
        washer.y - 46 - (i % 7 * 40 + 6 * Math.sin(i + t * 3)) * rise)
    })
    check.setVisible(run.checkpoint === dock)
  }
}
