import type { Scene } from 'phaser'
import type { ParcelLevel, Point } from '../levels/lounge'
import { freight } from '../levels/parcel'
import { Dispatch } from '../systems/dispatch'
import { reduced } from '../systems/feedback'
import type { RunState } from '../systems/run'

export function drawParcel(scene: Scene, level: ParcelLevel, slides: Map<string, Point>) {
  const ink = 0x59342c
  const texture = scene.textures.get('freight')
  const frames = {
    box: [0, 0, 220, 110], mesh: [230, 0, 70, 300], carton: [310, 0, 420, 290],
    laser: [740, 0, 264, 264], cat: [0, 332, 352, 242], van: [372, 362, 278, 186],
  } satisfies Record<string, [number, number, number, number]>
  for (const [key, rect] of Object.entries(frames)) if (!texture.has(key)) texture.add(key, 0, ...rect)
  const art = (key: keyof typeof frames, x: number, y: number, w: number, h: number) =>
    scene.add.image(x, y, 'freight', key).setOrigin(0).setDisplaySize(w, h)
  const label = (x: number, y: number, value: string, size = 24, color = '#fff5cf') =>
    scene.add.text(x, y, value, { font: 'bold ' + size + 'px "Microsoft YaHei", sans-serif', color }).setOrigin(.5)
  const panel = (x: number, y: number, w: number, h: number, color: number, radius = 10) => {
    const g = scene.add.graphics().setPosition(x, y)
    g.fillStyle(color).lineStyle(5, ink)
    return g.fillRoundedRect(0, 0, w, h, radius).strokeRoundedRect(0, 0, w, h, radius)
  }
  const overhead = (x: number, title: string, number: string) => {
    const g = scene.add.graphics().lineStyle(6, ink)
    for (const offset of [-114, 114]) g.lineBetween(x + offset, 78, x + offset, 163)
    panel(x - 157, 154, 314, 72, 0x246c6c, 16)
    g.lineStyle(2, 0xffde92).strokeRoundedRect(x - 148, 162, 296, 56, 10).setDepth(.1)
    label(x - 109, 189, number, 26, '#ffce64')
    label(x + 26, 189, title + '  →', 29)
  }
  overhead(405, '快递大逃亡', '01')
  overhead(1650, '自动分拣', '02')
  overhead(2920, '退货通道', '03')
  overhead(4840, '易碎品仓', '04')
  overhead(5930, '装货月台', '05')
  overhead(7510, '发车出口', '06')
  art('cat', 93, 283, 218, 150)
  panel(292, 290, 440, 112, 0xfff4cd, 22)
  label(512, 324, '第二幕  ·  猫猫出逃记', 27, '#a7412c')
  label(512, 368, '睡在纸箱里，竟然被寄走了！', 25, '#65382e')
  const water = scene.add.graphics()
  for (const pit of [level.sink!, level.water]) {
    const { x, width } = pit
    water.fillStyle(0x348499).fillRoundedRect(x, 599, width, 98, 26)
    water.fillStyle(0x76d6d4).fillRoundedRect(x, 599, width, 69, 25)
    for (let i = 30; i < width - 60; i += 85) {
      water.lineStyle(5, 0xd3fff1).lineBetween(x + i, 621, x + i + 38, 621)
      water.lineStyle(3, 0xe0fff2).lineBetween(x + i + 22, 647, x + i + 56, 647)
    }
    scene.add.image(x - 33, 650, 'signs', 'warning').setScale(.72)
  }
  const belts = level.belts.map(b => {
    const w = b.right - b.left
    panel(b.left, 604, w, 70, 0x275974, 26)
    const g = scene.add.graphics().lineStyle(7, 0x91dfdd)
    g.lineBetween(b.left + 20, 612, b.right - 20, 612)
    const n = Math.floor(w / 65)
    const arrows = scene.add.graphics().lineStyle(7, 0xffe49a)
    for (let i = 0; i < n - 1; i++) {
      const x = i * (w - 54) / n
      arrows.lineBetween(x, -15, x + 17, 0).lineBetween(x + 17, 0, x, 15)
    }
    return { b, arrows, stride: (w - 54) / n }
  })
  for (const s of level.scanners) {
    art('laser', s.x - 132, s.y - 260, 264, 264)
    label(s.x, s.y - 148, '▼', 28, '#be312f')
  }
  const moving: (() => void)[] = []
  for (const p of level.platforms) {
    if (['floor', 'roof', 'west', 'east'].includes(p.id)) continue
    const { x, y, width: w, height: h } = p
    const slide = slides.get(p.id)
    if (p.id === 'rack' || p.id === 'wall') {
      panel(x, y, w, h, 0x86503c)
      const cols = p.id === 'rack' ? 6 : 1
      const cw = (w - 110) / cols
      const rows = p.id === 'rack' ? 2 : 3
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) art('box', x + 55 + i * cw, y + 12 + j * (h - 18) / rows, cw, (h - 22) / rows)
      }
      panel(x, y, w, 22, 0x277c7a)
    } else {
      const rail = p.slide?.axis === 'y' ? scene.add.graphics() : undefined
      const box = art(p.id === 'van' ? 'van' : 'box', x, y, w, h)
      if (slide) {
        box.setTint(rail ? 0xffb19c : 0xa4f6ff)
        moving.push(() => {
          box.setPosition(slide.x, slide.y)
          if (!rail) return
          rail.clear().lineStyle(6, 0x694943)
          for (const dx of [22, w - 22]) rail.lineBetween(slide.x + dx, 0, slide.x + dx, slide.y)
        })
      }
    }
    if (p.climb) {
      art('mesh', x, y, 60, h)
      art('mesh', x + w - 60, y, 60, h)
    }
  }
  const { secret, lever, printer, box, dock } = level
  const sx = secret.x
  panel(sx - 402, 319, 804, 275, 0x225b57)
  label(sx, 403, '秘 密 仓  ·  猫 薄 荷', 33)
  const leaves = scene.add.graphics()
  for (const offset of [-421, -385, -295, -240, -179, -109, 109, 179, 240, 295, 385, 421]) {
    const x = sx + offset
    const h = Math.abs(offset) > 360 ? 28 : 96
    leaves.lineStyle(5, 0x2c7251).lineBetween(x, 603, x, 603 - h)
    for (let i = 1; i <= 3; i++) {
      leaves.fillStyle(i % 2 ? 0x69be6a : 0xc5db69).fillEllipse(x + (i % 2 ? 10 : -10), 602 - h * i / 3, 30, h / 3)
    }
  }
  const cover = art('carton', sx - 410, 316, 820, 242).setDepth(.6)
  for (const x of [sx - 410, sx + 350]) art('mesh', x, 316, 60, 242).setDepth(.7)
  const stamp = label(sx + 221, 382, '易碎品', 31, '#ab412f').setAngle(9).setDepth(.7)
  const flag = scene.add.image(dock.x - 126, dock.y, 'signs', 'flag').setOrigin(0, 1)
  scene.add.image(dock.x, dock.y + 8, 'props', 'rug')
  const check = label(flag.x + 42, flag.y - 106, '✓', 39, '#25877e')
  const machine = panel(printer.x - 78, printer.y - 98, 156, 98, 0x316b75)
  machine.fillStyle(0x372f40).fillRoundedRect(14, 16, 128, 30, 10)
  machine.fillStyle(0xff7563).fillRoundedRect(28, 27, 100, 9, 4)
  label(printer.x, printer.y - 24, '扫描机', 22)
  const leverArm = scene.add.graphics().setPosition(lever.x, lever.y - 13)
  leverArm.lineStyle(14, ink).lineBetween(0, 0, 0, -58)
  leverArm.fillStyle(0x4cd59f).lineStyle(5, ink).fillCircle(0, -60, 23).strokeCircle(0, -60, 23)
  panel(lever.x - 54, lever.y - 32, 108, 32, 0x247c72)
  const switchLabel = label(lever.x, lever.y - 17, '反向', 20)
  const shipment = art('box', 0, -81, 143, 81).setOrigin(.5, 0)
  const tag = label(0, -40, '退 回', 22).setBackgroundColor('#b83b31').setPadding(6, 3)
  const cargo = scene.add.container(box.x, box.y, [shipment, tag])
  const slips = Array.from({ length: 7 }, (_, i) => {
    const slip = label(printer.x + 45 * (i - 3), 180 + 14 * Math.abs(i - 3), '退件', 18, '#a7362c')
    return slip.setBackgroundColor('#fffbed').setPadding(7, 10).setAngle((i - 3) * 13)
  })
  return (run: RunState, x: number, y: number) => {
    const state = run.prank
    if (!(state instanceof Dispatch)) return
    for (const { b, arrows, stride } of belts) {
      const sign = Math.sign(state.belt(b.left, level.spawn.y))
      const shift = reduced ? 0 : Math.abs(b.speed) * run.elapsedMs / 1000 % stride
      arrows.setScale(sign, 1).setPosition((sign > 0 ? b.left : b.right) + sign * (24 + shift), 640)
    }
    for (const sync of moving) sync()
    const inside = Math.abs(x - sx) < 379 && y > 352
    cover.setVisible(!inside)
    stamp.setVisible(!inside)
    check.setVisible(run.checkpoint === dock)
    leverArm.setAngle(state.phase === 'ready' ? -25 : 25)
    switchLabel.setText(state.phase === 'ready' ? '反向' : '已反向')
    cargo.x = box.x - (box.x - printer.x - 85) * state.rolledMs / freight.rollMs
    for (const slip of slips) slip.setVisible(state.phase === 'caught')
  }
}
