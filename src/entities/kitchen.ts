import type { Scene } from 'phaser'
import type { RobotLevel } from '../levels/lounge'
import { reduced } from '../systems/feedback'
import type { RunState } from '../systems/run'
import { waterPhase } from '../systems/water'

export const frames = {
  dish: [0, 0, 228, 38], box: [0, 50, 206, 84], island: [238, 0, 380, 168],
  flour: [630, 0, 84, 110], print: [735, 0, 68, 68], tap: [0, 180, 132, 132],
  sink: [150, 180, 662, 94],
} satisfies Record<string, [number, number, number, number]>

export function drawKitchen(scene: Scene, level: RobotLevel) {
  const { sink, water, robot } = level
  const texture = scene.textures.get('cookware')
  for (const [name, frame] of Object.entries(frames)) {
    if (!texture.has(name)) texture.add(name, 0, ...frame)
  }
  const art = (x: number, y: number, frame: string) => scene.add.image(x, y, 'cookware', frame)
  if (sink) {
    art(sink.x, sink.y - 24, 'sink').setOrigin(0)
    scene.add.image(sink.x + sink.width / 2, sink.y - 55, 'signs', 'warning').setScale(0.7)
  }
  const x = water.x + water.width / 2
  art(x - 53, 0, 'tap').setOrigin(0)
  const stream = scene.add.graphics().setPosition(x, 129)
  stream.fillStyle(0x56c8ec, 0.88).fillRect(-26, 0, 52, water.y - 129)
  stream.fillTriangle(-26, 0, -50, water.y - 129, 26, water.y - 129)
    .fillTriangle(26, 0, 50, water.y - 129, -26, water.y - 129)
  stream.lineStyle(7, 0xd8ffff).lineBetween(-14, 4, -22, 443).lineBetween(14, 4, 20, 445)
  const flash = scene.add.graphics().setPosition(x, 130)
  flash.fillStyle(0xffdc55, 0.32).fillRect(-water.width / 2, 0, water.width, water.y - 130)
  for (let i = 0; i < 3; i++) {
    const y = 96 + i * 88
    flash.lineStyle(12, 0xc54446).lineBetween(-26, y, 0, y + 23).lineBetween(0, y + 23, 26, y)
    flash.lineStyle(5, 0xfff1d4).lineBetween(-26, y, 0, y + 23).lineBetween(0, y + 23, 26, y)
  }
  const sack = art(0, 0, 'flour').setOrigin(0.5, 1)
  const stamp = art(0, robot.y - 45, 'print').setDepth(1).setScale(0.8)
  const cloud = scene.add.graphics()
  for (let i = 0; i < 12; i++) {
    cloud.fillStyle(0xfff9e4, 0.88).fillCircle(24 * Math.cos(i * 4), 17 * Math.sin(i * 4), 4 + i)
  }
  return (run: RunState) => {
    const phase = waterPhase(water, run.elapsedMs)
    stream.setVisible(phase === 'on')
    flash.setVisible(phase === 'warning').setAlpha(reduced ? 1 : 0.72 + 0.28 * Math.cos(run.elapsedMs / 88))
    if (!('robotX' in run.prank)) return
    const { pose, flourProgress: t, robotX } = run.prank
    sack.setPosition(pose.x, pose.y).setAngle(pose.angle)
    cloud.setVisible(t > 0).setPosition(pose.x + 90 + 45 * t, pose.y + 145 * t * t)
    stamp.setVisible(run.prankDone).setX(robotX)
  }
}
