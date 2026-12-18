import type { Scene } from 'phaser'
import type { BalconyLevel, Point } from '../levels/lounge'
import { reduced } from '../systems/feedback'
import { Laundry } from '../systems/laundry'
import type { RunState } from '../systems/run'

const frames: Record<string, [number, number, number, number]> = {
  basket: [0, 0, 206, 84], bench: [214, 0, 240, 172], pot: [0, 94, 200, 94],
  rack: [462, 0, 224, 28], blue: [460, 36, 120, 100], gold: [590, 36, 120, 100],
  green: [460, 156, 120, 100], red: [590, 156, 120, 100], arrow: [264, 202, 56, 56],
  coral: [0, 199, 80, 84], lemon: [84, 199, 80, 84], aqua: [168, 199, 80, 84],
}

export function drawBalcony(scene: Scene, level: BalconyLevel, slides: Map<string, Point>) {
  const texture = scene.textures.get('laundry')
  for (const [name, frame] of Object.entries(frames)) {
    if (!texture.has(name)) texture.add(name, 0, ...frame)
  }
  const art = (x: number, y: number, frame: string) => scene.add.image(x, y, 'laundry', frame)
  for (const basin of [level.sink, level.water]) {
    if (!basin) continue
    const { x, y, width } = basin
    const pool = scene.add.graphics().setPosition(x, y)
    pool.fillStyle(0x407c88).fillRoundedRect(-5, -11, width + 10, 65, 28)
    pool.fillStyle(0x63cee2).fillRoundedRect(0, -5, width, 53, 24)
    pool.lineStyle(5, 0xd2ffff)
    for (let i = 15; i < width - 42; i += 46) {
      pool.lineBetween(i, 7, i + 20, 12).lineBetween(i + 20, 12, i + 40, 7)
      pool.lineBetween(i + 19, 32, i + 36, 32)
    }
    scene.add.image(x + width / 2, y - 49, 'signs', 'warning').setScale(0.72)
  }
  const racks = Array.from(slides, ([id, platform]) => {
    const ropes = scene.add.graphics().setPosition(platform.x, 0)
    for (const x of [22, 202]) {
      ropes.lineStyle(5, 0x846449).lineBetween(x, -500, x, 12)
      ropes.lineStyle(2, 0xffe9af).lineBetween(x - 1, -500, x - 1, 12)
    }
    const towel = id === 'middle' ? undefined : art(platform.x + 112, 0, id).setOrigin(0.5, 0).setDepth(1)
    return { platform, ropes, towel }
  })
  const socks = level.socks.map(({ id, x, y, facing }) => {
    const peg = scene.add.graphics().setPosition(x, y - 80)
    peg.lineStyle(3, 0x90634d).lineBetween(0, -360, 0, 0)
    peg.fillStyle(0xffbe50).lineStyle(3, 0x703f31)
    peg.fillRoundedRect(-6, -16, 12, 24, 4).strokeRoundedRect(-6, -16, 12, 24, 4)
    const arrow = art(x, y - 116, 'arrow').setFlipX(facing < 0).setScale(0.82)
    const icon = art(x, y, id).setOrigin(0.4, 1).setFlipX(facing < 0).setDepth(1)
    return { icon, arrow, peg }
  })
  return ({ prank, elapsedMs }: RunState) => {
    if (!(prank instanceof Laundry)) return
    for (const { platform, ropes, towel } of racks) {
      ropes.y = platform.y
      if (towel) towel.y = platform.y + 4
    }
    socks.forEach(({ icon, arrow, peg }, i) => {
      const pose = prank.pose(i)
      arrow.setVisible(pose.hanging)
      peg.setVisible(pose.hanging)
      const sway = pose.hanging && !reduced ? 4 * Math.sin(elapsedMs / 370 + i) : 0
      icon.setPosition(pose.x, pose.y).setAngle((reduced ? 0 : pose.angle) + sway)
        .setScale(1 - 0.34 * Math.max(0, (pose.y - 432) / 90))
    })
  }
}
