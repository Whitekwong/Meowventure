import type { Scene } from 'phaser'
import { viewport } from '../config/game'
import type { ChristmasLevel } from '../levels/lounge'
import { Bells } from '../systems/bells'
import { reduced } from '../systems/feedback'
import type { RunState } from '../systems/run'

export const frames = {
  tree: [0, 0, 410, 520], sleigh: [420, 0, 350, 104], bell: [790, 0, 100, 100],
  red: [420, 120, 260, 176], mint: [420, 310, 260, 176], gold: [700, 120, 195, 176],
} satisfies Record<string, [number, number, number, number]>

export function drawChristmas(scene: Scene, level: ChristmasLevel) {
  const texture = scene.textures.get('festive')
  for (const [name, frame] of Object.entries(frames)) {
    if (!texture.has(name)) texture.add(name, 0, ...frame)
  }
  const tree = scene.add.image(2710, 604, 'festive', 'tree').setOrigin(0.5, 1)
  const lights = scene.add.graphics().setPosition(tree.x, tree.y - tree.height)
  for (const [x, y] of [[0, 56], [-58, 215], [57, 214], [0, 228], [-80, 311], [78, 310], [0, 329]] as const) {
    const r = y === 56 ? 66 : 21
    lights.fillStyle(0xffe876, 0.35).fillCircle(x, y, r)
    lights.fillStyle(0xfff9bd).fillCircle(x, y, y === 56 ? 18 : 10)
  }
  const bells = level.bells.map(({ x, y, id }) => {
    const beam = scene.add.graphics().setPosition(x, y - 44)
    for (let r = 70; r > 30; r -= 8) beam.fillStyle(0xffdf59, 0.16).fillCircle(0, 0, r)
    const bell = scene.add.image(x, y - 88, 'festive', 'bell').setOrigin(0.5, 0).setScale(0.9)
    const tick = scene.add.graphics().setPosition(x, y - 112)
    tick.fillStyle(0x147568).fillCircle(0, 0, 19)
    tick.lineStyle(5, 0xfffada).lineBetween(-10, 0, -3, 8).lineBetween(-3, 8, 11, -8)
    return { id, beam, bell, tick }
  })
  const snow = scene.add.graphics().setScrollFactor(0)
  const { width, height } = viewport
  return (run: RunState) => {
    if (!(run.prank instanceof Bells)) return
    lights.setVisible(run.prankDone)
    const t = reduced ? 0 : run.elapsedMs / 1000
    for (const { id, beam, bell, tick } of bells) {
      const rung = run.prank.rung.has(id)
      tick.setVisible(rung)
      beam.setVisible(!rung)
      bell.setAngle(rung ? 0 : 9 * Math.sin(t * 3)).setAlpha(rung ? 0.7 : 1)
    }
    snow.clear().fillStyle(0xffffff, 0.75)
    for (let i = 0; i < 82; i++) {
      snow.fillCircle((i * 137) % width + 14 * Math.sin(t + i), (i * 79 + t * (33 + i % 5 * 9)) % height, 1 + i % 4)
    }
  }
}
