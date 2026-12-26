import type { Scene } from 'phaser'
import type { Cat } from '../config/cats'
import type { RoofLevel } from '../levels/lounge'
import { flight as f } from '../levels/roof'
import { Rooftop } from '../systems/roof'
import { reduced } from '../systems/feedback'
import type { RunState } from '../systems/run'

export function drawRoof(scene: Scene, level: RoofLevel, cat: Cat) {
  const g = scene.add.graphics()
  const ink = 0x302848, mint = 0x88ffe4, warm = 0xffda85, pink = 0xff787b
  function box(x: number, y: number, w: number, h: number, color: number, r = 9) {
    g.fillStyle(color).lineStyle(5, ink).fillRoundedRect(x, y, w, h, r).strokeRoundedRect(x, y, w, h, r)
  }
  function sign(x: number, y: number, text: string) {
    return scene.add.text(x, y, text, { font: 'bold 24px sans-serif', color: '#fff3c6',
      backgroundColor: '#382f58', padding: { x: 13, y: 6 } }).setOrigin(.5)
  }
  // Cache one screen of tiles so Canvas needn't redraw ten roofs every frame.
  if (!scene.textures.exists('tiles')) {
    const tiles = scene.add.graphics().fillStyle(ink).fillRect(0, 0, 1280, 116)
    for (let i = 0; i < 1280; i += 80) {
      for (let j = 0; j < 3; j++) {
        tiles.fillStyle([0x474676, 0x515788, 0x6577a3][j]!).fillRoundedRect(i, 76 - j * 38, 76, 50, 16)
      }
      tiles.fillStyle(0x98c8d5).fillRoundedRect(i + 7, 1, 62, 6, 3)
    }
    tiles.generateTexture('tiles', 1280, 116)
    tiles.destroy()
  }
  for (let x = 0; x < level.worldBounds.width; x += 1280) scene.add.image(x, 604, 'tiles').setOrigin(0)
  for (const { x, y, width: w, height, climb, oneWay } of level.platforms) {
    if (climb) {
      box(x, y, w, height, 0x508ba0, 25)
      for (let i = 0; i < 3; i++) box(x - 6, y + i * 110, w + 12, 26, 0x9bd6d5)
      for (const side of [x, x + w - 34]) {
        box(side, y, 34, height, ink)
        for (let dy = 14; dy < height; dy += 29) {
          g.lineStyle(7, warm).lineBetween(side + 4, y + dy, side + 17, y + dy - 10)
            .lineBetween(side + 17, y + dy - 10, side + 30, y + dy)
        }
      }
      g.fillStyle(0x366983).fillCircle(x + 192, y + 130, 64)
      g.fillStyle(0xb2f0ea).fillTriangle(x + 163, y + 126, x + 221, y + 126, x + 192, y + 71)
        .fillCircle(x + 192, y + 128, 29)
    } else if (oneWay) {
      for (const side of [x, x + w]) box(side - 6, y - 12, 12, 226, 0x847093, 5)
      g.lineStyle(9, ink).lineBetween(x, y, x + w, y).lineStyle(4, warm).lineBetween(x, y, x + w, y)
      for (let i = 0; i < 5; i++) {
        const left = x + 34 + i * 99
        box(left, y + 3, 76, 78 + i % 2 * 20, [pink, warm, mint][i % 3]!)
        g.fillStyle(0xffffff, .6).fillRect(left, y + 60, 76, 6)
        for (const pin of [10, 56]) box(left + pin, y - 8, 10, 24, warm, 4)
      }
    }
  }
  for (const x of level.vents) {
    box(x - 105, 547, 210, 55, 0x779dbc)
    for (let i = -4; i <= 4; i++) box(x + i * 20 - 5, 559, 10, 30, mint, 5)
  }
  for (const x of level.shelters) {
    box(x - f.shelter, 490, 2 * f.shelter, 110, 0x265368)
    for (let i = 0; i < 6; i++) box(x - f.shelter + i * 50, 461, 50, 45, i % 2 ? mint : 0xfff3c6)
    sign(x, 434, '▰  猫饼避光')
  }
  for (const p of [level.water, level.sink]) {
    scene.add.image(p.x + p.width / 2, p.y, 'props', 'water').setDisplaySize(p.width, 49)
    scene.add.image(p.x + p.width / 2, p.y - 65, 'signs', 'warning').setScale(.7)
  }
  scene.add.image(level.dock.x, 610, 'props', 'rug')
  for (const x of [f.start, f.finish]) {
    box(x - 10, 347, 20, 256, ink)
    sign(x, 335, x === f.start ? '巡逻区   ❯❯' : '到家啦！')
    for (let i = 0; i < 6; i++) g.fillStyle(i % 2 ? warm : pink).fillRect(x - 10, 375 + i * 40, 20, 20)
  }
  const dishes = level.mirrors.map(({ x, y }) => {
    box(x - 8, y - 97, 16, 97, ink)
    const dish = scene.add.ellipse(x, y - 100, 106, 39, 0xbce7ff).setStrokeStyle(7, ink)
    scene.add.image(x - 75, y - 119, 'signs', 'swipe').setScale(.72)
    return dish
  })
  const ad = level.mirrors[1].x + 380
  box(ad - 152, 240, 304, 225, 0xce4270, 25)
  g.lineStyle(7, warm).strokeRoundedRect(ad - 140, 252, 280, 200, 22)
  scene.add.image(ad, 339, 'cat', cat.id).setScale(1.85)
  sign(ad, 428, '喵牌 · 鲜鱼罐头')
  box(12380, 186, 370, 353, 0xa65757)
  box(12408, 214, 314, 280, warm)
  box(12555, 213, 20, 275, 0xfff2ca)
  box(12330, 504, 470, 100, 0xf4a65f)
  sign(12565, 301, '给你留着灯呢')
  const rain = scene.add.graphics().setScrollFactor(0)
  const light = scene.add.graphics()
  const drone = scene.add.container(0, 168)
  for (const side of [-1, 1]) {
    drone.add(scene.add.rectangle(side * 63, -5, 17, 37, ink))
    drone.add(scene.add.ellipse(side * 63, -29, 88, 16, mint).setStrokeStyle(5, ink))
  }
  drone.add(scene.add.ellipse(0, 0, 152, 84, 0xffefa9).setStrokeStyle(7, ink))
  drone.add(scene.add.ellipse(0, 4, 109, 61, ink))
  const eye = scene.add.arc(0, 3, 18, 0, 360, false, pink)
  drone.add(eye)
  const status = sign(0, 0, '')
  return (run: RunState, x: number) => {
    const state = run.prank
    if (!(state instanceof Rooftop)) return
    const t = reduced ? 0 : run.elapsedMs
    rain.clear().lineStyle(2, 0xd9f7ff, .4 * Math.min(1, Math.max(0, (12300 - x) / 700)))
    for (let i = 0; i < 95; i++) {
      const u = (i * 113 + t * .16) % 1320 - 35, v = (i * 97 + t * .75) % 750 - 30
      rain.lineBetween(u, v, u + 6, v + 28)
    }
    light.clear()
    for (const vent of level.vents) {
      if (Math.abs(vent - x) > 840) continue
      for (let i = 0; i < 5; i++) {
        const y = 523 - (i * 45 + t * .14) % 225
        light.lineStyle(7, mint, (y - 274) / 250).lineBetween(vent - 37, y, vent, y - 17).lineBetween(vent, y - 17, vent + 37, y)
      }
    }
    dishes.forEach((dish, i) => {
      const on = i ? run.prankDone : state.phase !== 'ready'
      dish.setAngle(on ? 35 : -35).setFillStyle(on ? mint : 0xffd88d)
      if (on) light.lineStyle(6, mint, .74).lineBetween(dish.x, dish.y, dish.x + 380, i ? 338 : 90)
    })
    const dx = state.drone
    const diverted = state.mode === 'decoy'
    const color = diverted || state.sheltered ? mint : state.mode === 'search' && !state.lock ? warm : pink
    const visible = state.mode !== 'clear'
    drone.setX(dx).setVisible(visible)
    eye.setFillStyle(color)
    status.setPosition(dx, 242).setVisible(visible)
    if (!visible) return
    const bottom = diverted ? 370 : 604
    light.fillStyle(color, .24).fillTriangle(dx, 175, dx - f.beam, bottom, dx + f.beam, bottom)
      .lineStyle(6, color).lineBetween(dx - f.beam, bottom, dx + f.beam, bottom)
    if (state.lock) {
      const limit = state.mode === 'search' ? f.lockMs : f.interceptMs
      light.fillStyle(ink).fillRoundedRect(dx - 65, 265, 130, 12, 6)
      light.fillStyle(pink).fillRect(dx - 62, 268, 124 * Math.min(1, state.lock / limit), 6)
    }
    status.setText(diverted ? '目标已抓获？' : state.sheltered ? '信号丢失' : state.mode === 'intercept' ?
      '拦截！快跑' : state.mode === 'track' ? '追踪中' : state.lock ? '发现目标！' : '搜索中')
  }
}
